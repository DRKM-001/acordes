"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";
import type { DictKey } from "@/lib/i18n/dictionaries";

const tabs: { href: string; label: DictKey; match: (p: string) => boolean }[] = [
  { href: "/manage", label: "manager.mySongs", match: (p) => p === "/manage" || p.startsWith("/songs/") },
  { href: "/manage/setlists", label: "manager.mySetlists", match: (p) => p === "/manage/setlists" || p === "/setlists/new" },
  { href: "/manage/settings", label: "manager.settings", match: (p) => p === "/manage/settings" },
];

export function ManagerNav() {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav className="mx-auto flex w-full max-w-5xl gap-1 px-4 text-sm">
      {tabs.map((tab) => {
        const active = tab.match(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "border-b-2 px-2 py-2 transition-colors",
              active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t(tab.label)}
          </Link>
        );
      })}
    </nav>
  );
}
