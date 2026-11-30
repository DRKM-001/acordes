"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { showToast } from "@/components/toast";
import { KeySelect } from "@/components/key-select";

/**
 * A list row whose actions hide behind a left swipe on touch screens.
 * On devices with a mouse (hover), `inline` actions show at the end of the row instead.
 */
const CloseCtx = createContext<() => void>(() => {});
export const useCloseSwipe = () => useContext(CloseCtx);

const TOUCH = "[@media(hover:hover)]:hidden";
const MOUSE = "hidden [@media(hover:hover)]:flex";

export function SwipeRow({
  children,
  actions,
  inline,
  className,
}: {
  children: ReactNode;
  /** Revealed by swiping left (touch). */
  actions: ReactNode;
  /** Shown at the end of the row on hover-capable devices. */
  inline?: ReactNode;
  className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef<{
    x: number;
    y: number;
    base: number;
    dragging: boolean;
  } | null>(null);
  const [offset, setOffset] = useState(0);
  const [anim, setAnim] = useState(true);
  const open = offset !== 0;
  const width = () => panel.current?.offsetWidth ?? 0;
  const close = () => {
    setAnim(true);
    setOffset(0);
  };

  return (
    <CloseCtx.Provider value={close}>
      <div className={cn("relative overflow-hidden", className)}>
        <div
          ref={panel}
          className={cn("absolute inset-y-0 right-0 flex", TOUCH)}
          aria-hidden={!open}
        >
          {actions}
        </div>
        <div
          className="relative flex items-center gap-3 bg-background"
          style={{
            transform: `translateX(${offset}px)`,
            transition: anim ? "transform 180ms ease-out" : "none",
            touchAction: "pan-y",
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "touch") return;
            start.current = {
              x: e.clientX,
              y: e.clientY,
              base: offset,
              dragging: false,
            };
          }}
          onPointerMove={(e) => {
            const s = start.current;
            if (!s) return;
            const dx = e.clientX - s.x;
            const dy = e.clientY - s.y;
            if (!s.dragging) {
              if (Math.abs(dx) < 8) return;
              if (Math.abs(dy) > Math.abs(dx)) {
                start.current = null; // vertical scroll — let it go
                return;
              }
              s.dragging = true;
              setAnim(false);
            }
            const w = width();
            setOffset(Math.max(-w - 24, Math.min(0, s.base + dx)));
          }}
          onPointerUp={() => {
            const s = start.current;
            start.current = null;
            if (!s?.dragging) return;
            setAnim(true);
            const w = width();
            setOffset(offset < -w / 3 ? -w : 0);
          }}
          onPointerCancel={() => {
            start.current = null;
            setAnim(true);
            setOffset((o) => (o < -width() / 3 ? -width() : 0));
          }}
          onClickCapture={(e) => {
            if (open) {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        >
          <div className="min-w-0 flex-1">{children}</div>
          {inline && (
            <div className={cn("shrink-0 items-center gap-2", MOUSE)}>
              {inline}
            </div>
          )}
        </div>
      </div>
    </CloseCtx.Provider>
  );
}

/**
 * Removes a row, then offers "Deshacer" for a few seconds.
 * `variant="panel"` fills a swipe panel; `variant="icon"` is the small ✕ for mouse users.
 */
export function RemoveWithUndo({
  remove,
  restore,
  label,
  removedText,
  undoText,
  variant,
}: {
  remove: () => Promise<void>;
  restore: () => Promise<void>;
  label: string;
  removedText: string;
  undoText: string;
  variant: "panel" | "icon";
}) {
  const [pending, start] = useTransition();
  const close = useCloseSwipe();
  const run = () =>
    start(async () => {
      close();
      await remove();
      showToast({
        message: removedText,
        action: { label: undoText, run: () => restore() },
      });
    });
  if (variant === "icon")
    return (
      <button
        type="button"
        onClick={run}
        disabled={pending}
        aria-label={label}
        className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
      >
        <X className="size-3.5" />
      </button>
    );
  return (
    <button
      type="button"
      onClick={run}
      disabled={pending}
      className="flex min-w-18 flex-col items-center justify-center gap-0.5 bg-destructive px-3 font-sans text-[11px] font-medium text-white disabled:opacity-60"
    >
      <X className="size-4" />
      {label}
    </button>
  );
}

/** "Tono" action for the swipe panel: a key picker that saves on change and closes the row. */
export function SwipeKeyAction({
  action,
  value,
  original,
  minor,
  label,
}: {
  action: (fd: FormData) => Promise<void>;
  value: string;
  original?: string | null;
  minor?: boolean;
  label: string;
}) {
  const close = useCloseSwipe();
  return (
    <form
      action={action}
      className="flex min-w-18 flex-col items-center justify-center gap-0.5 bg-muted px-2 font-sans text-[11px] font-medium"
    >
      <span>{label}</span>
      <KeySelect
        value={value}
        original={original}
        minor={minor}
        label={label}
        onChanged={close}
        className="h-7 border-border bg-background text-sm"
      />
    </form>
  );
}
