"use client";

import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PrefsRows } from "@/components/prefs-rows";
import { useT } from "@/lib/i18n/client";

/** Theme + language for visitors who aren't signed in (signed-in users get these in the avatar menu). */
export function PrefsMenu() {
  const t = useT();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={t("prefs.title")} />}
      >
        <Globe className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <PrefsRows />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
