"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MAX = 160;

export function BioField({
  defaultValue,
  label,
  placeholder,
}: {
  defaultValue: string;
  label: string;
  placeholder: string;
}) {
  const [v, setV] = useState(defaultValue);
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label htmlFor="bio">{label}</Label>
        <span
          className={`font-mono text-[11px] tabular-nums ${v.length > MAX - 20 ? "text-foreground" : "text-muted-foreground"}`}
        >
          {v.length}/{MAX}
        </span>
      </div>
      <Textarea
        id="bio"
        name="bio"
        rows={2}
        maxLength={MAX}
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder={placeholder}
        className="resize-none"
      />
    </div>
  );
}
