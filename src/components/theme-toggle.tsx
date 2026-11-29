"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/** Material-style slide switch: sun on the left (light), moon on the right (dark). */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors outline-none",
        "focus-visible:ring-3 focus-visible:ring-ring/50",
        isDark ? "border-primary bg-primary" : "border-border bg-muted",
        className
      )}
    >
      {/* track icons */}
      <Sun className={cn("absolute left-1.5 size-3.5 transition-opacity", isDark ? "opacity-0" : "opacity-60 text-foreground")} />
      <Moon className={cn("absolute right-1.5 size-3.5 transition-opacity", isDark ? "opacity-60 text-primary-foreground" : "opacity-0")} />
      {/* thumb */}
      <span
        className={cn(
          "pointer-events-none relative z-10 flex size-6 items-center justify-center rounded-full shadow-sm transition-transform duration-200 ease-out",
          isDark ? "translate-x-[22px] bg-background text-foreground" : "translate-x-0.5 bg-background text-foreground"
        )}
      >
        {isDark ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
      </span>
    </button>
  );
}
