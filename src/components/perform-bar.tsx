"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Play, Pause, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { useAutoHideChrome } from "@/components/use-auto-hide";
import { cn } from "@/lib/utils";

const SPEEDS = [8, 14, 22, 32, 46]; // px per second

/** Bottom bar for single-song performance mode: exit, autoscroll play/pause + speed, wake lock. */
export function PerformBar({
  exitHref,
  title,
}: {
  exitHref: string;
  title: string;
}) {
  const t = useT();
  const [running, setRunning] = useState(false);
  useAutoHideChrome(running);
  const [speed, setSpeed] = useState(1);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const carry = useRef(0);

  // Autoscroll loop
  useEffect(() => {
    if (!running) return;
    last.current = performance.now();
    const step = (now: number) => {
      const dt = (now - last.current) / 1000;
      last.current = now;
      carry.current += SPEEDS[speed] * dt;
      const px = Math.floor(carry.current);
      if (px > 0) {
        window.scrollBy(0, px);
        carry.current -= px;
      }
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) {
        setRunning(false);
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [running, speed]);

  // Tap the sheet (not the bar) to pause/resume; keyboard space too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        setRunning((r) => !r);
      }
      if (e.key === "ArrowUp")
        setSpeed((s) => Math.min(SPEEDS.length - 1, s + 1));
      if (e.key === "ArrowDown") setSpeed((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the screen awake.
  useEffect(() => {
    type WL = { release: () => Promise<void> };
    let lock: WL | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<WL> };
    };
    const acquire = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === "visible")
          lock = await nav.wakeLock.request("screen");
      } catch {}
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, []);

  return (
    <div
      className="perform-chrome perform-bar fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-3">
        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          render={<Link href={exitHref} />}
          aria-label={t("play.exit")}
        >
          <X className="size-5" />
        </Button>
        <div className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
          {title} · {t("perform.scroll")}
        </div>
        <div className="flex items-center gap-1 rounded-md border px-1 py-0.5 font-mono text-xs">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setSpeed((s) => Math.max(0, s - 1))}
            disabled={speed === 0}
            aria-label="−"
          >
            <Minus className="size-3.5" />
          </Button>
          <span className="w-10 text-center tabular-nums">
            {Array.from({ length: SPEEDS.length }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "inline-block h-2 w-1 rounded-sm align-middle",
                  i <= speed ? "bg-foreground" : "bg-muted-foreground/30",
                  i > 0 && "ml-0.5",
                )}
              />
            ))}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setSpeed((s) => Math.min(SPEEDS.length - 1, s + 1))}
            disabled={speed === SPEEDS.length - 1}
            aria-label="+"
          >
            <Plus className="size-3.5" />
          </Button>
        </div>
        <Button
          variant={running ? "outline" : "default"}
          size="icon-lg"
          className="size-11"
          onClick={() => setRunning((r) => !r)}
          aria-label={running ? t("perform.pause") : t("perform.play")}
        >
          {running ? <Pause className="size-5" /> : <Play className="size-5" />}
        </Button>
      </div>
    </div>
  );
}
