"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function subscribe() {
  return () => {};
}

function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  // Dark is the default, so that is what the server renders.
  const showsDark = !mounted || resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-11"
      aria-label={showsDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(showsDark ? "light" : "dark")}
    >
      {showsDark ? <Sun /> : <Moon />}
    </Button>
  );
}
