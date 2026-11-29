"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";

const subscribe = () => () => {};

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => unknown;
};

/** Material-style slide switch: sun on the left (light), moon on the right (dark). */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";
  const t = useT();

  function flip() {
    const next = isDark ? "light" : "dark";
    const doc = document as DocWithVT;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setTheme(next);
      return;
    }
    if (!doc.startViewTransition) {
      const html = document.documentElement;
      html.classList.add("theme-fade");
      setTheme(next);
      window.setTimeout(() => html.classList.remove("theme-fade"), 350);
      return;
    }

    // Quiet cross-fade between the two themes (see globals.css for timing).
    doc.startViewTransition(() => setTheme(next));
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? t("theme.toLight") : t("theme.toDark")}
      onClick={flip}
      className={cn(
        // iOS-style switch, scaled down; "on" uses the theme's primary so it blends in
        "group relative inline-flex h-[20px] w-[34px] shrink-0 items-center rounded-full p-[2px] outline-none",
        "transition-colors duration-200 ease-out focus-visible:ring-3 focus-visible:ring-ring/50",
        isDark ? "bg-primary/80" : "bg-foreground/15",
        className
      )}
    >
      <span
        className={cn(
          "pointer-events-none h-[16px] w-[16px] rounded-full bg-white",
          "shadow-[0_2px_5px_rgba(0,0,0,0.2),0_1px_1px_rgba(0,0,0,0.12)]",
          "transition-[transform,width] duration-200 ease-out group-active:w-[20px]",
          isDark ? "translate-x-[14px] group-active:translate-x-[10px]" : "translate-x-0"
        )}
      />
    </button>
  );
}
