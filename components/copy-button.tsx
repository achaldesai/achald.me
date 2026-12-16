"use client";

import { useEffect, useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="min-h-11 cursor-pointer rounded-[0.25rem] border-2 border-input px-4 font-semibold transition-colors hover:border-foreground"
    >
      <span aria-live="polite">
        {{ idle: "Copy address", copied: "Copied", failed: "Couldn't copy, select it instead" }[state]}
      </span>
    </button>
  );
}
