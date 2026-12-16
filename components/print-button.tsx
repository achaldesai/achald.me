"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="min-h-12 cursor-pointer rounded-[0.25rem] border-2 border-input px-5 text-[1.125rem] font-semibold transition-colors hover:border-foreground"
    >
      Print this page
    </button>
  );
}
