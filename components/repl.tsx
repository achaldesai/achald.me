"use client";

import { useEffect, useRef, useState } from "react";
import { InterpreterClient, type InterpreterResult } from "@/lib/interpreter-client";
import { cn } from "@/lib/utils";

// This language has no loops, so every example leans on functions instead.
const EXAMPLES: { name: string; source: string }[] = [
  {
    name: "Closures",
    source: `let adder = fn(x) { fn(y) { x + y } };
let addTen = adder(10);
puts(addTen(5), addTen(32));
adder("mon")("key")`,
  },
  {
    name: "Map from fold",
    source: `let fold = fn(xs, acc, f) {
  if (len(xs) == 0) { acc }
  else { fold(rest(xs), f(acc, first(xs)), f) }
};
let map = fn(xs, f) {
  fold(xs, [], fn(acc, x) { push(acc, f(x)) })
};
map([1, 2, 3, 4], fn(n) { n * n })`,
  },
  {
    name: "Y combinator",
    source: `let Y = fn(f) {
  fn(x) { x(x) }(fn(x) { f(fn(n) { x(x)(n) }) })
};
let factorial = Y(fn(self) {
  fn(n) { if (n < 2) { 1 } else { n * self(n - 1) } }
});
factorial(20)`,
  },
];

export function Repl() {
  const [source, setSource] = useState(EXAMPLES[0].source);
  const [result, setResult] = useState<InterpreterResult | null>(null);
  const [busy, setBusy] = useState(false);
  const client = useRef<InterpreterClient | null>(null);
  // Bumped whenever a pending result stops being wanted.
  const currentRun = useRef(0);

  useEffect(
    () => () => {
      currentRun.current++;
      client.current?.dispose();
    },
    [],
  );

  // The runtime is only downloaded the first time someone presses Run.
  const run = async () => {
    if (busy) return;
    const id = ++currentRun.current;
    const wanted = () => id === currentRun.current;
    setBusy(true);
    try {
      client.current ??= new InterpreterClient();
      await client.current.load();
      if (!wanted()) return;
      await client.current.reset();
      if (!wanted()) return;
      const next = await client.current.run(source);
      if (wanted()) setResult(next);
    } catch (error) {
      if (wanted()) {
        setResult({ ok: false, output: error instanceof Error ? error.message : "The interpreter didn't load." });
      }
    } finally {
      if (wanted()) setBusy(false);
    }
  };

  const choose = (example: string) => {
    currentRun.current++;
    setSource(example);
    setResult(null);
    setBusy(false);
  };

  return (
    <div className="min-w-0 rounded-[0.375rem] border-2 border-input bg-background">
      <div className="flex flex-wrap gap-x-1 gap-y-1 border-b-2 border-input p-2" role="group" aria-label="Example programs">
        {EXAMPLES.map((example) => (
          <button
            key={example.name}
            type="button"
            aria-pressed={source === example.source}
            onClick={() => choose(example.source)}
            className="min-h-11 cursor-pointer rounded-[0.25rem] px-3.5 font-semibold text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-foreground aria-pressed:underline aria-pressed:decoration-2 aria-pressed:underline-offset-4"
          >
            {example.name}
          </button>
        ))}
      </div>
      <label htmlFor="monkey-source" className="sr-only">
        Monkey program
      </label>
      <textarea
        id="monkey-source"
        value={source}
        onChange={(event) => setSource(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void run();
          }
        }}
        rows={9}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="block w-full resize-y bg-transparent p-4 font-mono text-base leading-relaxed -outline-offset-4 sm:p-5"
      />
      <div className="flex flex-wrap items-start gap-4 border-t-2 border-input p-4 sm:p-5">
        <button
          type="button"
          onClick={run}
          aria-disabled={busy}
          className="min-h-11 min-w-24 cursor-pointer rounded-[0.25rem] border-2 border-primary bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:border-foreground aria-disabled:cursor-progress"
        >
          {busy ? "Running" : "Run"}
        </button>
        <output
          htmlFor="monkey-source"
          className={cn(
            "min-h-[4.5rem] min-w-0 flex-1 basis-56 pt-2 font-mono text-base break-words whitespace-pre-wrap",
            result === null && "font-sans text-muted-foreground",
            result && !result.ok && "text-stop",
          )}
        >
          {result === null ? "Press Run to see the result. Edit the program first if you like." : result.output || "(no output)"}
        </output>
      </div>
    </div>
  );
}
