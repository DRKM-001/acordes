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
  if (pathname === "/") return [{ label: "Songs" }];
  if (pathname === "/songs/new") return [{ label: "Songs", href: "/" }, { label: "Add song" }];
  if (/^\/songs\/[^/]+\/edit$/.test(pathname)) return [{ label: "Songs", href: "/" }, { label: "Edit song" }];
  if (pathname.startsWith("/songs/")) return [{ label: "Songs", href: "/" }, { label: "Song" }];
  if (pathname === "/setlists") return [{ label: "Set lists" }];
  if (pathname === "/setlists/new") return [{ label: "Set lists", href: "/setlists" }, { label: "New set list" }];
  if (pathname.startsWith("/setlists/")) return [{ label: "Set lists", href: "/setlists" }, { label: "Set list" }];
  if (pathname === "/login") return [{ label: "Sign in" }];
  return [];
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
