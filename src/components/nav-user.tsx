"use client";

import Link from "next/link";
import { LogInIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { UserMenuWide } from "@/components/user-menu";
import type { Viewer } from "@/lib/viewer";
import { useT } from "@/lib/i18n/client";

export function NavUser({ viewer, signOut }: { viewer: Viewer | null; signOut: () => Promise<void> }) {
  const { isMobile } = useSidebar();
  const t = useT();

  if (!viewer) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" render={<Link href="/login" />}>
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg"><LogInIcon className="size-4" /></AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{t("nav.signIn")}</span>
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <UserMenuWide
          viewer={viewer}
          signOut={signOut}
          side={isMobile ? "bottom" : "right"}
          render={
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            />
          }
        />
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
