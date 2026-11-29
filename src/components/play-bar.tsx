"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { warmPages } from "@/components/sw-register";
import { OfflineBadge } from "@/components/offline-badge";

type Entry = { id: string; title: string; key: string | null };

export function PlayBar({
  basePath,
  name,
  index,
  songs,
}: {
  /** e.g. "/setlists/abc" or "/events/xyz" — play is `${basePath}/play`, exit goes to basePath. */
  basePath: string;
  name: string;
  index: number; // 1-based
  songs: Entry[];
}) {
  const router = useRouter();
  const t = useT();
  const total = songs.length;
  const href = (i: number) => `${basePath}/play?i=${i}`;
  const prev = index > 1 ? index - 1 : null;
  const next = index < total ? index + 1 : null;

  // keyboard: ← → (and space/PageDown for next), Esc exits
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (
        (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") &&
        next
      ) {
        e.preventDefault();
        router.push(href(next));
      }
      if ((e.key === "ArrowLeft" || e.key === "PageUp") && prev) {
        e.preventDefault();
        router.push(href(prev));
      }
      if (e.key === "Escape") router.push(basePath);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router, basePath]); // eslint-disable-line react-hooks/exhaustive-deps

  // prefetch neighbours so flipping is instant
  useEffect(() => {
    if (next) router.prefetch(href(next));
    if (prev) router.prefetch(href(prev));
  }, [prev, next, router]); // eslint-disable-line react-hooks/exhaustive-deps

  // swipe left/right anywhere on the page
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const start = (e: TouchEvent) => {
      touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const end = (e: TouchEvent) => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current.x;
      const dy = e.changedTouches[0].clientY - touch.current.y;
      touch.current = null;
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
      if (dx < 0 && next) router.push(href(next));
      if (dx > 0 && prev) router.push(href(prev));
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [prev, next, router]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-cache every song of the set so the whole thing works if the connection drops mid-set.
  useEffect(() => {
    warmPages(songs.map((_, i) => href(i + 1)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the screen awake while playing (re-acquire when the tab comes back)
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
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-3">
        <Button
          variant="ghost"
          size="icon"
          nativeButton={false}
          render={<Link href={basePath} />}
          aria-label={t("play.exit")}
        >
          <X className="size-5" />
        </Button>

        <div className="min-w-0 flex-1">
          <select
            aria-label={t("play.jump")}
            value={index}
            onChange={(e) => router.push(href(Number(e.target.value)))}
            className="h-9 w-full truncate rounded-md border border-input bg-background px-2 font-mono text-[13px]"
          >
            {songs.map((s, i) => (
              <option key={s.id} value={i + 1}>
                {i + 1}. {s.title}
                {s.key ? ` (${s.key})` : ""}
              </option>
            ))}
          </select>
          <div className="mt-0.5 flex items-center gap-2 truncate px-0.5 font-mono text-[10px] text-muted-foreground">
            <span className="truncate">
              {name} · {index} / {total}
            </span>
            <OfflineBadge />
          </div>
        </div>

        <Button
          variant="outline"
          size="icon-lg"
          className="size-11"
          disabled={!prev}
          nativeButton={false}
          render={<Link href={prev ? href(prev) : "#"} />}
          aria-label={t("play.prev")}
        >
          <ChevronLeft className="size-5" />
        </Button>
        <Button
          variant="default"
          size="icon-lg"
          className="size-11"
          disabled={!next}
          nativeButton={false}
          render={<Link href={next ? href(next) : "#"} />}
          aria-label={t("play.next")}
        >
          <ChevronRight className="size-5" />
        </Button>
      </div>
    </div>
  );
}
