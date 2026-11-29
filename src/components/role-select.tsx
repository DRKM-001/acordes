"use client";

import { useTransition } from "react";
import type { OrgRole } from "@/lib/types";

export function RoleSelect({
  value,
  disabled,
  labels,
  onChange,
}: {
  value: OrgRole;
  disabled?: boolean;
  labels: Record<OrgRole, string>;
  onChange: (role: OrgRole) => Promise<void>;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      value={value}
      disabled={disabled || pending}
      onChange={(e) => start(() => onChange(e.target.value as OrgRole))}
      className="h-7 rounded-md border bg-background px-2 font-mono text-xs disabled:opacity-60"
    >
      {(["owner", "admin", "member"] as OrgRole[]).map((r) => (
        <option key={r} value={r}>
          {labels[r]}
        </option>
      ))}
    </select>
  );
}
