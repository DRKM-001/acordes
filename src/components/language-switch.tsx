"use client";

import { useTransition } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale, useT } from "@/lib/i18n/client";
import { setLocale } from "@/lib/i18n/actions";
import type { Locale } from "@/lib/i18n/dictionaries";

export function LanguageSwitch() {
  const locale = useLocale();
  const t = useT();
  const [pending, start] = useTransition();

  const choose = (l: Locale) => start(() => void setLocale(l));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 rounded-lg px-2 text-muted-foreground"
            aria-label={t("lang.label")}
            disabled={pending}
          />
        }
      >
        <Globe className="size-4" />
        <ChevronDown className="size-3 opacity-70" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => choose("en")}>
            <span className="flex-1">{t("lang.english")}</span>
            {locale === "en" && <Check className="size-4" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => choose("es")}>
            <span className="flex-1">{t("lang.spanish")}</span>
            {locale === "es" && <Check className="size-4" />}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
