"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

/**
 * Share a URL: native share sheet on phones (navigator.share), otherwise copy to clipboard.
 * `path` is site-relative; the origin is taken from the current page.
 */
export function ShareButton({
  path,
  title,
  size = "icon-sm",
  className,
  label,
  enable,
}: {
  path: string;
  title: string;
  size?: "icon-xs" | "icon-sm" | "sm";
  className?: string;
  label?: boolean;
  /** Called first when the item isn't link-visible yet (turns link sharing on). */
  enable?: () => Promise<void>;
}) {
  const t = useT();
  const [done, setDone] = useState(false);

  async function share(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}${path}`;
    try {
      if (enable) await enable();
      if (
        navigator.share &&
        /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
      ) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      /* user cancelled the share sheet */
    }
  }

  const Icon = done ? Check : Share2;
  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      onClick={share}
      aria-label={t("share.copy")}
      title={t("share.copy")}
      className={cn(
        "text-muted-foreground hover:text-foreground",
        done && "text-chord",
        className,
      )}
    >
      <Icon className={size === "icon-xs" ? "size-3.5" : "size-4"} />
      {label && (done ? t("share.copied") : t("share.share"))}
    </Button>
  );
}
