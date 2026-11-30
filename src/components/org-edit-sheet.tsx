"use client";

import { useActionState, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n/client";
import type { OrgEditState } from "@/lib/org/actions";

/** Edit name, address (slug) and description in a sheet. */
export function OrgEditSheet({
  open,
  onClose,
  org,
  action,
}: {
  open: boolean;
  onClose: () => void;
  org: { name: string; slug: string; description: string | null };
  action: (prev: OrgEditState, fd: FormData) => Promise<OrgEditState>;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, null);
  const [slug, setSlug] = useState(org.slug);
  const [desc, setDesc] = useState(org.description ?? "");

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  const err = state?.error;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      <form
        action={formAction}
        className="relative max-h-[85dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl border bg-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">{t("orgPage.edit")}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="org-name">{t("orgPage.name")}</Label>
          <Input
            id="org-name"
            name="name"
            required
            maxLength={60}
            defaultValue={org.name}
          />
          {err === "name" && (
            <p className="text-xs text-destructive">{t("orgPage.errName")}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="org-slug">{t("orgPage.address")}</Label>
          <div className="flex items-center rounded-md border bg-background focus-within:ring-3 focus-within:ring-ring/50">
            <span className="shrink-0 pl-3 font-mono text-xs text-muted-foreground">
              acordes.io/org/
            </span>
            <input
              id="org-slug"
              name="slug"
              required
              maxLength={40}
              value={slug}
              onChange={(e) =>
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))
              }
              className="h-9 min-w-0 flex-1 bg-transparent pr-3 font-mono text-xs outline-none"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
          {err === "slugFormat" && (
            <p className="text-xs text-destructive">
              {t("orgPage.errSlugFormat")}
            </p>
          )}
          {err === "slugTaken" && (
            <p className="text-xs text-destructive">
              {t("orgPage.errSlugTaken")}
            </p>
          )}
          {slug !== org.slug && !err && (
            <p className="font-mono text-[11px] text-muted-foreground">
              {t("orgPage.slugNote")}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="org-desc">{t("orgPage.description")}</Label>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {desc.length}/200
            </span>
          </div>
          <Textarea
            id="org-desc"
            name="description"
            rows={3}
            maxLength={200}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={t("orgPage.descriptionPlaceholder")}
            className="resize-none"
          />
        </div>

        {err === "generic" && (
          <p className="text-xs text-destructive">{t("orgPage.errGeneric")}</p>
        )}
        <Button type="submit" disabled={pending} className="h-10 w-full sm:h-9">
          {pending && <Loader2 className="size-4 animate-spin" />}{" "}
          {t("orgPage.save")}
        </Button>
      </form>
    </div>,
    document.body,
  );
}
