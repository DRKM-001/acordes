"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

const MAJOR = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

/**
 * Tiny key picker that submits its form on change.
 * `value` is the current override (or "" for original); `original` shows in the reset option.
 */
export function KeySelect({
  name = "key",
  value,
  original,
  label,
  minor = false,
  className,
  onChanged,
}: {
  name?: string;
  value: string;
  original?: string | null;
  label: string;
  minor?: boolean;
  className?: string;
  onChanged?: () => void;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  const keys = minor ? MAJOR.map((k) => k + "m") : MAJOR;
  return (
    <select
      ref={ref}
      name={name}
      aria-label={label}
      defaultValue={value}
      onChange={() => {
        ref.current?.form?.requestSubmit();
        onChanged?.();
      }}
      className={cn(
        "h-6 rounded-md border border-transparent bg-transparent px-1 font-mono text-xs font-bold text-chord",
        "hover:border-border focus:border-border focus:outline-none",
        className,
      )}
    >
      <option value="">{original ? `${original} ·` : "—"}</option>
      {keys.map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </select>
  );
}
