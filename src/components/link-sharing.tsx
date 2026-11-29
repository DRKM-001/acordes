"use client";

import { useTransition } from "react";
import { Globe, Lock } from "lucide-react";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

/** Small pill showing whether anyone with the link can open this; click to toggle. */
export function LinkSharing({
  isPublic,
  toggle,
}: {
  isPublic: boolean;
  toggle: (next: boolean) => Promise<void>;
}) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => toggle(!isPublic))}
      className={cn(
        "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] transition-colors",
        isPublic
          ? "border-chord/40 text-chord"
          : "text-muted-foreground hover:text-foreground",
        pending && "opacity-60",
      )}
      title={isPublic ? t("share.linkOnHint") : t("share.linkOffHint")}
    >
      {isPublic ? <Globe className="size-3" /> : <Lock className="size-3" />}
      {isPublic ? t("share.linkOn") : t("share.linkOff")}
    </button>
  );
}
