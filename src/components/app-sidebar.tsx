"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListMusicIcon, Music2Icon, PlusIcon, LibraryIcon, ListPlusIcon, UserIcon, ListChecksIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { NavUser } from "@/components/nav-user";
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
  email,
  signOut,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  email: string | null;
  signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const mine = useSearchParams().get("mine") === "1";
  const isActive = (href: string) => (href === "/" ? pathname === "/" || pathname.startsWith("/songs/") : pathname.startsWith(href));

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <Music2Icon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">acordes</span>
                <span className="truncate text-xs text-muted-foreground">chords &amp; set lists</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Library</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={isActive("/") && !mine} render={<Link href="/" />}>
                  <LibraryIcon /> <span>Songs</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={isActive("/setlists") && !mine} render={<Link href="/setlists" />}>
                  <ListMusicIcon /> <span>Set lists</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {email && (
          <SidebarGroup>
            <SidebarGroupLabel>Mine</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={pathname === "/" && mine} render={<Link href="/?mine=1" />}>
                    <UserIcon /> <span>My songs</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={pathname === "/setlists" && mine} render={<Link href="/setlists?mine=1" />}>
                    <ListChecksIcon /> <span>My set lists</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {email && (
          <SidebarGroup>
            <SidebarGroupLabel>Create</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={pathname === "/songs/new"} render={<Link href="/songs/new" />}>
                    <PlusIcon /> <span>Add song</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={pathname === "/setlists/new"} render={<Link href="/setlists/new" />}>
                    <ListPlusIcon /> <span>New set list</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <NavUser email={email} signOut={signOut} />
      </SidebarFooter>
    </Sidebar>
  );
}
