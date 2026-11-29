"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListMusicIcon, Music2Icon, PlusIcon, LibraryIcon, ListPlusIcon, ListChecksIcon, ExternalLinkIcon, SettingsIcon } from "lucide-react";
import { NavUser } from "@/components/nav-user";
import type { Viewer } from "@/lib/viewer";
import { useT } from "@/lib/i18n/client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar({
  viewer,
  signOut,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  viewer: Viewer | null;
  signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const t = useT();

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/manage" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <Music2Icon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">acordes</span>
                <span className="truncate text-xs text-muted-foreground">{t("manager.tagline")}</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("manager.mine")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/manage" || pathname.startsWith("/songs/")} render={<Link href="/manage" />}>
                  <LibraryIcon /> <span>{t("manager.mySongs")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/manage/setlists"} render={<Link href="/manage/setlists" />}>
                  <ListChecksIcon /> <span>{t("manager.mySetlists")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t("manager.create")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/songs/new"} render={<Link href="/songs/new" />}>
                  <PlusIcon /> <span>{t("manager.addSong")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/setlists/new"} render={<Link href="/setlists/new" />}>
                  <ListPlusIcon /> <span>{t("manager.newSetlist")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-auto">
          <SidebarGroupLabel>{t("manager.publicSite")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/manage/settings"} render={<Link href="/manage/settings" />}>
                  <SettingsIcon /> <span>{t("manager.settings")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton render={<Link href="/" />}>
                  <ExternalLinkIcon /> <span>{t("manager.allSongs")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton render={<Link href="/setlists" />}>
                  <ListMusicIcon /> <span>{t("manager.allSetlists")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser viewer={viewer} signOut={signOut} />
      </SidebarFooter>
    </Sidebar>
  );
}
