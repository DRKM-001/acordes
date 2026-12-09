"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type PickerItem = {
  id: string;
  title: string;
  artist?: string | null;
  key?: string | null;
  /** Optional heading the item is listed under (e.g. "Tu biblioteca", "Comunidad"). Pass items already in section order. */
  section?: string;
};

const fold = (x: string) =>
  x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Search-as-you-type picker: type a few letters, tap a result, it's added.
 * Accent-insensitive. Works for songs and set lists. Calls `onPick(id)` (a bound server action).
 */
export function SongPicker({
  items,
  onPick,
  placeholder,
  emptyText,
  autoFocus,
  className,
}: {
  items: PickerItem[];
  onPick: (id: string) => Promise<void>;
  placeholder: string;
  emptyText: string;
  autoFocus?: boolean;
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const terms = fold(q).split(/\s+/).filter(Boolean);
    const pool = terms.length
      ? items.filter((s) => {
          const hay = fold(`${s.title} ${s.artist ?? ""}`);
          return terms.every((t) => hay.includes(t));
        })
      : items;
    return pool.slice(0, 20);
  }, [items, q]);

  function pick(id: string) {
    setQ("");
    setOpen(false);
    start(() => onPick(id));
    inputRef.current?.focus();
  }

  return (
    <div className={cn("relative font-mono text-[13px]", className)}>
      <div className="flex h-9 items-center gap-2 rounded-md border border-input bg-background px-2">
        {pending ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          <Search className="size-4 text-muted-foreground" />
        )}
        <input
          ref={inputRef}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              e.preventDefault();
              pick(results[active].id);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
        />
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {items.length}
        </span>
      </div>
      {open && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {results.length === 0 ? (
            <li className="px-2 py-1.5 text-muted-foreground">{emptyText}</li>
          ) : (
            results.map((s, i) => (
              <li key={s.id}>
                {s.section && s.section !== results[i - 1]?.section && (
                  <div className="px-2 pt-2 pb-1 text-[10px] tracking-wider text-muted-foreground uppercase">
                    {s.section}
                  </div>
                )}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(s.id)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded px-2 py-1.5 text-left",
                    i === active
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-accent/60",
                  )}
                >
                  <Plus className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-foreground">{s.title}</span>
                    {s.artist && (
                      <span className="text-muted-foreground">
                        {" "}
                        — {s.artist}
                      </span>
                    )}
                  </span>
                  {s.key && (
                    <span className="shrink-0 text-xs font-bold text-chord">
                      {s.key}
                    </span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
