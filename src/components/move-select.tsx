"use client";

import { useRef } from "react";
import { FolderInput } from "lucide-react";

/** Compact "Mover a…" picker that submits its form on change. */
export function MoveSelect({
  options,
  label,
}: {
  options: { id: string; name: string }[];
  label: string;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  return (
    <label className="relative inline-flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground">
      <FolderInput className="size-3" />
      <span>{label}</span>
      <select
        ref={ref}
        name="org_id"
        aria-label={label}
        defaultValue=""
        onChange={() => ref.current?.form?.requestSubmit()}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}
