"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

type Entry = { id: string; title: string; key: string | null };

export function PlayBar({
  setlistId,
  setlistName,
  index,
  songs,
}: {
  setlistId: string;
  setlistName: string;
  index: number; // 1-based
  songs: Entry[];
}) {
  const router = useRouter();
  const t = useT();
  const total = songs.length;
  const href = (i: number) => `/setlists/${setlistId}/play?i=${i}`;
  const prev = index > 1 ? index - 1 : null;
  const next = index < total ? index + 1 : null;

  // keyboard: ← → (and space/enter for next)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if ((e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") && next) { e.preventDefault(); router.push(href(next)); }
      if ((e.key === "ArrowLeft" || e.key === "PageUp") && prev) { e.preventDefault(); router.push(href(prev)); }
      if (e.key === "Escape") router.push(`/setlists/${setlistId}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, router, setlistId]); // eslint-disable-line react-hooks/exhaustive-deps

  // prefetch neighbours so the swipe feels instant
  useEffect(() => {
    if (next) router.prefetch(href(next));
    if (prev) router.prefetch(href(prev));
  }, [prev, next, router]); // eslint-disable-line react-hooks/exhaustive-deps

  // swipe left/right anywhere on the page
  const touch = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const start = (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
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
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchend", end); };
  }, [prev, next, router]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="sticky top-14 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-12 max-w-2xl items-center gap-2 px-4">
        <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href={`/setlists/${setlistId}`} />} aria-label={t("play.exit")}>
          <X className="size-4" />
        </Button>
        <div className="min-w-0 flex-1 truncate text-sm">
          <span className="font-medium">{setlistName}</span>
        </div>

        <select
          aria-label={t("play.jump")}
          value={index}
          onChange={(e) => router.push(href(Number(e.target.value)))}
          className="h-7 max-w-[40vw] truncate rounded-md border border-input bg-background px-2 font-mono text-xs"
        >
          {songs.map((s, i) => (
            <option key={s.id} value={i + 1}>
              {i + 1}. {s.title}{s.key ? ` (${s.key})` : ""}
            </option>
          ))}
        </select>

        <span className="font-mono text-xs text-muted-foreground tabular-nums">{index} / {total}</span>
        <Button variant="ghost" size="icon-sm" disabled={!prev} nativeButton={false} render={<Link href={prev ? href(prev) : "#"} />} aria-label={t("play.prev")}>
          <ChevronLeft className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" disabled={!next} nativeButton={false} render={<Link href={next ? href(next) : "#"} />} aria-label={t("play.next")}>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
