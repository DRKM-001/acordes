"use client";

import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Fragment } from "react";
import { useT } from "@/lib/i18n/client";
import type { DictKey } from "@/lib/i18n/dictionaries";

function crumbs(pathname: string): { label: DictKey; href?: string }[] {
  if (pathname === "/manage") return [{ label: "crumb.mySongs" }];
  if (pathname === "/manage/setlists") return [{ label: "crumb.mySetlists" }];
  if (pathname === "/manage/settings") return [{ label: "crumb.settings" }];
  if (pathname === "/songs/new") return [{ label: "crumb.mySongs", href: "/manage" }, { label: "crumb.addSong" }];
  if (/^\/songs\/[^/]+\/edit$/.test(pathname)) return [{ label: "crumb.mySongs", href: "/manage" }, { label: "crumb.editSong" }];
  if (pathname === "/setlists/new") return [{ label: "crumb.mySetlists", href: "/manage/setlists" }, { label: "crumb.newSetlist" }];
  return [{ label: "crumb.manage" }];
}

export function Breadcrumbs() {
  const t = useT();
  const items = crumbs(usePathname());
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator className="hidden md:block" />}
            <BreadcrumbItem className={i < items.length - 1 ? "hidden md:block" : ""}>
              {c.href ? <BreadcrumbLink href={c.href}>{t(c.label)}</BreadcrumbLink> : <BreadcrumbPage>{t(c.label)}</BreadcrumbPage>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
