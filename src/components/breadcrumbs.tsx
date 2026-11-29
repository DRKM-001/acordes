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

function crumbs(pathname: string): { label: string; href?: string }[] {
  if (pathname === "/manage") return [{ label: "My songs" }];
  if (pathname === "/manage/setlists") return [{ label: "My set lists" }];
  if (pathname === "/manage/settings") return [{ label: "Settings" }];
  if (pathname === "/songs/new") return [{ label: "My songs", href: "/manage" }, { label: "Add song" }];
  if (/^\/songs\/[^/]+\/edit$/.test(pathname)) return [{ label: "My songs", href: "/manage" }, { label: "Edit song" }];
  if (pathname === "/setlists/new") return [{ label: "My set lists", href: "/manage/setlists" }, { label: "New set list" }];
  return [{ label: "Manage" }];
}

export function Breadcrumbs() {
  const items = crumbs(usePathname());
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator className="hidden md:block" />}
            <BreadcrumbItem className={i < items.length - 1 ? "hidden md:block" : ""}>
              {c.href ? <BreadcrumbLink href={c.href}>{c.label}</BreadcrumbLink> : <BreadcrumbPage>{c.label}</BreadcrumbPage>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
