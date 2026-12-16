// Runs the Monkey interpreter (Go compiled to WebAssembly) off the main thread.
// Built by scripts/build-interpreter-wasm.sh and driven by lib/interpreter-client.ts.
//
// In:   { id, type: "run", source } | { id, type: "reset" }
// Out:  { type: "ready" } | { type: "load-error", message }
//       { id, type: "result", ok, output }
//       { id, type: "crash", reason: "stack-overflow" | "out-of-memory" | "unknown" }
//
// After "load-error" or "crash" this worker is finished: terminate it and start another.

"use strict";

const MAX_PRINTED_BYTES = 10_000;

let printed = "";
let printedBytes = 0;
let crashReport = "";
let exited = false;

const loaded = load().then(
  () => self.postMessage({ type: "ready" }),
  (error) => self.postMessage({ type: "load-error", message: describe(error) }),
);

self.onmessage = async ({ data }) => {
  await loaded;
  self.postMessage({ id: data.id, ...handle(data) });
};

async function load() {
  importScripts("wasm_exec.js");

  const decoder = new TextDecoder();
  self.fs.writeSync = (fd, bytes) => {
    if (fd === 1) {
      const room = Math.max(0, MAX_PRINTED_BYTES - printedBytes);
      printed += decoder.decode(bytes.subarray(0, room));
      printedBytes += bytes.length;
    } else if (crashReport.length < 1000) {
      // The Go runtime names the fatal error first, then prints a long trace.
      crashReport += decoder.decode(bytes);
    }
    return bytes.length;
  };

  const go = new self.Go();
  go.exit = () => {
    exited = true;
  };
  const { instance } = await instantiate("monkey.wasm", go.importObject);

  // Resolves only if the Go program exits, which it never does in normal use.
  // It runs up to its final select{} before this call returns.
  go.run(instance).catch(() => {
    exited = true;
  });
  if (exited || typeof self.monkeyEval !== "function") {
    throw new Error("The Go runtime did not start");
  }
}

async function instantiate(url, importObject) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}`);
  }
  if (WebAssembly.instantiateStreaming) {
    try {
      return await WebAssembly.instantiateStreaming(response.clone(), importObject);
    } catch {
      // Usually a server that doesn't send application/wasm. Use the whole body.
    }
  }
  return WebAssembly.instantiate(await response.arrayBuffer(), importObject);
}

function handle(request) {
  printed = "";
  printedBytes = 0;
  crashReport = "";

  let result;
  try {
    if (request.type === "reset") {
      self.monkeyReset();
      result = { ok: true, output: "", error: "", isNull: false };
    } else {
      result = self.monkeyEval(request.source);
    }
  } catch (error) {
    // Deep recursion can exhaust the browser's own stack before Go's limit.
    return { type: "crash", reason: crashReason(`${crashReport} ${describe(error)}`) };
  }
  if (exited || !result) {
    return { type: "crash", reason: crashReason(crashReport) };
  }

  const lines = [];
  if (printedBytes > 0) lines.push(printed.replace(/\n$/, ""));
  if (printedBytes > MAX_PRINTED_BYTES) lines.push("... output truncated");
  if (!result.ok) {
    lines.push(result.error);
  } else if (result.isNull ? printedBytes === 0 : result.output !== "") {
    // puts returns null, so a program that printed something doesn't also show it.
    lines.push(result.output);
  }
  return { type: "result", ok: result.ok, output: lines.join("\n") };
}

function crashReason(text) {
  if (/stack|recursion/i.test(text)) return "stack-overflow";
  if (/out of memory|cannot allocate/i.test(text)) return "out-of-memory";
  return "unknown";
}

function describe(error) {
  return error instanceof Error ? error.message : String(error);
}
