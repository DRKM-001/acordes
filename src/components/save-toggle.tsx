"use client";

import { useOptimistic, useTransition } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { saveSong, unsaveSong } from "@/lib/library/actions";
import { showToast } from "@/components/toast";
import { useT } from "@/lib/i18n/client";

/** 🔖 Save a song to your library / remove it. `variant="label"` shows text next to the icon. */
export function SaveToggle({
  songId,
  saved,
  variant = "icon",
  className,
}: {
  songId: string;
  saved: boolean;
  variant?: "icon" | "label";
  className?: string;
}) {
  const t = useT();
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(saved);
  const toggle = () =>
    start(async () => {
      setOn(!on);
      if (on) {
        await unsaveSong(songId);
        showToast({ message: t("library.removed") });
      } else {
        await saveSong(songId);
        showToast({ message: `✓ ${t("library.saved")}` });
      }
    });
  const Icon = on ? BookmarkCheck : Bookmark;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }}
      aria-pressed={on}
      aria-label={on ? t("library.inLibrary") : t("library.save")}
      title={on ? t("library.inLibrary") : t("library.save")}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground",
        variant === "icon"
          ? "size-7 justify-center hover:bg-muted"
          : "h-7 px-2 text-xs hover:bg-muted",
        on && "text-chord hover:text-chord",
        className,
      )}
    >
      <Icon className="size-4" />
      {variant === "label" && (on ? t("library.inLibrary") : t("library.save"))}
    </button>
  );
}
