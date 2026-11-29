"use client";

import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLocale, useT } from "@/lib/i18n/client";
import { setLocale } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/i18n/dictionaries";

/** Theme + language rows for inside a dropdown menu. Plain rows, so clicking them doesn't close the menu. */
export function PrefsRows() {
  const t = useT();
  const locale = useLocale();
  const [pending, start] = useTransition();
  const choose = (l: Locale) => start(() => void setLocale(l));
  const seg = (on: boolean) =>
    cn(
      "rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors",
      on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
    );

  return (
    <div className="space-y-0.5 px-2 py-1 text-sm">
      <div className="flex h-7 items-center justify-between">
        <span>{t("prefs.dark")}</span>
        <ThemeToggle />
      </div>
      <div className="flex h-7 items-center justify-between">
        <span>{t("lang.label")}</span>
        <div className="flex gap-0.5 rounded bg-muted/60 p-0.5">
          <button type="button" disabled={pending} onClick={() => choose("en")} className={seg(locale === "en")}>EN</button>
          <button type="button" disabled={pending} onClick={() => choose("es")} className={seg(locale === "es")}>ES</button>
        </div>
      </div>
    </div>
  );
}
