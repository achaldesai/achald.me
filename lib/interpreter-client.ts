// Runs Monkey programs in a Web Worker that hosts the Go interpreter compiled to
// WebAssembly. The worker's message protocol is described in
// public/interpreter/worker.js.

const WORKER_URL = "/interpreter/worker.js";
const LOAD_TIMEOUT_MS = 30_000;
const RUN_TIMEOUT_MS = 3_000;
const RESET_TIMEOUT_MS = 3_000;

const RESTARTED = "The interpreter was restarted with a clean environment.";
const SHUT_DOWN = "The interpreter was shut down.";

export type InterpreterResult = { ok: boolean; output: string };

type CrashReason = "stack-overflow" | "out-of-memory" | "unknown";

type Request = { type: "run"; source: string } | { type: "reset" };

type Reply =
  | { type: "result"; ok: boolean; output: string }
  | { type: "crash"; reason: CrashReason }
  | { type: "timeout" }
  | { type: "closed" };

type WorkerMessage =
  | { type: "ready" }
  | { type: "load-error"; message: string }
  | ({ id: number } & Extract<Reply, { type: "result" | "crash" }>);

/**
 * Calls are handled one at a time in order, so a timeout covers only its own
 * program. run() and reset() never reject.
 *
 * dispose() stops the worker and settles everything outstanding. Calling load()
 * or run() afterwards starts again from scratch, which keeps the client usable
 * when React StrictMode runs an effect's cleanup and then the effect again.
 */
export class InterpreterClient {
  private session: Session | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private generation = 0;

  load(): Promise<void> {
    return this.openSession().ready;
  }

  run(source: string, timeoutMs = RUN_TIMEOUT_MS): Promise<InterpreterResult> {
    return this.enqueue(async (isCurrent) => {
      if (!isCurrent()) return { ok: false, output: SHUT_DOWN };

      const session = this.openSession();
      try {
        await session.ready;
      } catch (error) {
        return { ok: false, output: (error as Error).message };
      }
      return toResult(await session.send({ type: "run", source }, timeoutMs), timeoutMs);
    });
  }

  reset(): Promise<void> {
    return this.enqueue(async (isCurrent) => {
      const session = this.session;
      // With no live worker there is nothing to clear: the next one starts clean.
      if (!isCurrent() || !session || session.closed) return;
      try {
        await session.ready;
      } catch {
        return;
      }
      // If this fails the session closes itself, which also clears the environment.
      await session.send({ type: "reset" }, RESET_TIMEOUT_MS);
    });
  }

  dispose(): void {
    this.generation++;
    this.session?.close({ type: "closed" });
    this.session = null;
  }

  private openSession(): Session {
    if (!this.session || this.session.closed) this.session = new Session();
    return this.session;
  }

  private enqueue<T>(task: (isCurrent: () => boolean) => Promise<T>): Promise<T> {
    const generation = this.generation;
    const result = this.queue.then(() => task(() => generation === this.generation));
    this.queue = result.catch(() => {});
    return result;
  }
}

/** One worker, from start to termination. A closed session is never reused. */
class Session {
  readonly ready: Promise<void>;
  closed = false;

  private worker: Worker | null = null;
  private lastId = 0;
  private pending: { id: number; settle: (reply: Reply) => void } | null = null;
  private loadTimer: ReturnType<typeof setTimeout> | undefined;
  private onReady!: () => void;
  private onLoadFailed!: (error: Error) => void;

  constructor() {
    this.ready = new Promise((resolve, reject) => {
      this.onReady = resolve;
      this.onLoadFailed = reject;
    });
    // Callers still see the rejection. This only covers a preload nobody awaits.
    this.ready.catch(() => {});

    this.loadTimer = setTimeout(
      () => this.failLoad("it took too long to download"),
      LOAD_TIMEOUT_MS,
    );
    try {
      this.worker = new Worker(WORKER_URL);
    } catch {
      this.failLoad("this browser blocked or doesn't support Web Workers");
      return;
    }
    this.worker.onmessage = (event: MessageEvent<WorkerMessage>) => this.receive(event.data);
    this.worker.onerror = (event) => {
      event.preventDefault();
      // Before "ready" this means worker.js itself failed; after it, a crash.
      this.failLoad("its script failed to load");
    };
  }

  /** Resolves with exactly one reply. Any reply but a result closes the session. */
  send(request: Request, timeoutMs: number): Promise<Reply> {
    if (this.closed || !this.worker) return Promise.resolve({ type: "closed" });

    const id = ++this.lastId;
    const worker = this.worker;
    return new Promise((resolve) => {
      const timer = setTimeout(() => this.close({ type: "timeout" }), timeoutMs);
      this.pending = {
        id,
        settle: (reply) => {
          clearTimeout(timer);
          this.pending = null;
          resolve(reply);
        },
      };
      worker.postMessage({ id, ...request });
    });
  }

  close(reply: Reply): void {
    if (this.closed) return;
    this.closed = true;
    clearTimeout(this.loadTimer);
    this.worker?.terminate();
    this.onLoadFailed(new Error(SHUT_DOWN)); // No effect once ready has settled.
    this.pending?.settle(reply);
  }

  private receive(message: WorkerMessage): void {
    if (this.closed) return;
    if (message.type === "ready") {
      clearTimeout(this.loadTimer);
      this.onReady();
    } else if (message.type === "load-error") {
      this.failLoad(message.message);
    } else if (message.id === this.pending?.id) {
      if (message.type === "crash") this.close(message);
      else this.pending.settle(message);
    }
  }

  private failLoad(cause: string): void {
    this.onLoadFailed(new Error(`The interpreter could not be loaded: ${cause}.`));
    this.close({ type: "crash", reason: "unknown" });
  }
}

function toResult(reply: Reply, timeoutMs: number): InterpreterResult {
  switch (reply.type) {
    case "result":
      return { ok: reply.ok, output: reply.output };
    case "timeout": {
      const seconds = timeoutMs / 1000;
      const limit = `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
      return { ok: false, output: `Program stopped: it ran for more than ${limit}. ${RESTARTED}` };
    }
    case "crash":
      return { ok: false, output: `Program stopped: ${CRASH_CAUSES[reply.reason]}. ${RESTARTED}` };
    case "closed":
      return { ok: false, output: SHUT_DOWN };
  }
}

const CRASH_CAUSES: Record<CrashReason, string> = {
  "stack-overflow": "it recursed too deeply and overflowed the stack",
  "out-of-memory": "it ran out of memory",
  unknown: "the Go runtime crashed",
};
