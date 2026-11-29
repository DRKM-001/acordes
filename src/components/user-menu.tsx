"use client";

import Link from "next/link";
import { LayoutDashboard, LogOut, Settings, ChevronsUpDownIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials, type Viewer } from "@/lib/viewer";

export function UserAvatar({ viewer, className }: { viewer: Viewer; className?: string }) {
  return (
    <Avatar className={className}>
      {viewer.avatarUrl && <AvatarImage src={viewer.avatarUrl} alt={viewer.name} />}
      <AvatarFallback className="text-xs">{initials(viewer.name)}</AvatarFallback>
    </Avatar>
  );
}

function MenuItems({ viewer, signOut }: { viewer: Viewer; signOut: () => Promise<void> }) {
  return (
    <>
      <DropdownMenuLabel className="font-normal">
        <div className="truncate text-sm font-medium">{viewer.name}</div>
        {viewer.email && <div className="truncate text-xs text-muted-foreground">{viewer.email}</div>}
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem render={<Link href="/manage" />}>
        <LayoutDashboard className="size-4" /> Manage songs
      </DropdownMenuItem>
      <DropdownMenuItem render={<Link href="/manage/settings" />}>
        <Settings className="size-4" /> Settings
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => void signOut()}>
        <LogOut className="size-4" /> Sign out
      </DropdownMenuItem>
    </>
  );
}

/** Compact avatar button for the public site header. */
export function UserMenu({ viewer, signOut }: { viewer: Viewer; signOut: () => Promise<void> }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu" />}
      >
        <UserAvatar viewer={viewer} className="size-7" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <MenuItems viewer={viewer} signOut={signOut} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Wide trigger used inside the sidebar footer. */
export function UserMenuWide({
  viewer,
  signOut,
  side = "right",
  render,
}: {
  viewer: Viewer;
  signOut: () => Promise<void>;
  side?: "right" | "bottom";
  render: React.ReactElement;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={render}>
        <UserAvatar viewer={viewer} className="size-8 rounded-lg" />
        <div className="grid flex-1 text-left text-sm leading-tight">
          <span className="truncate font-medium">{viewer.name}</span>
          {viewer.email && <span className="truncate text-xs text-muted-foreground">{viewer.email}</span>}
        </div>
        <ChevronsUpDownIcon className="ml-auto size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-(--anchor-width) min-w-56 rounded-lg" side={side} align="end" sideOffset={4}>
        <MenuItems viewer={viewer} signOut={signOut} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
