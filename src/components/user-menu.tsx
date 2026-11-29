"use client";

import Link from "next/link";
import { Library, ListChecks, Plus, ListPlus, LogOut, Settings, ChevronsUpDownIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials, type Viewer } from "@/lib/viewer";
import { useT } from "@/lib/i18n/client";

export function UserAvatar({ viewer, className }: { viewer: Viewer; className?: string }) {
  return (
    <Avatar className={className}>
      {viewer.avatarUrl && <AvatarImage src={viewer.avatarUrl} alt={viewer.name} />}
      <AvatarFallback className="text-xs">{initials(viewer.name)}</AvatarFallback>
    </Avatar>
  );
}

function MenuItems({ viewer, signOut }: { viewer: Viewer; signOut: () => Promise<void> }) {
  const t = useT();
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuLabel className="font-normal">
          <div className="truncate text-sm font-medium">{viewer.name}</div>
          {viewer.email && <div className="truncate text-xs text-muted-foreground">{viewer.email}</div>}
        </DropdownMenuLabel>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/manage" />}>
          <Library className="size-4" /> {t("manager.mySongs")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/manage/setlists" />}>
          <ListChecks className="size-4" /> {t("manager.mySetlists")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/songs/new" />}>
          <Plus className="size-4" /> {t("manager.addSong")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/setlists/new" />}>
          <ListPlus className="size-4" /> {t("manager.newSetlist")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/manage/settings" />}>
          <Settings className="size-4" /> {t("manager.settings")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem onClick={() => void signOut()}>
          <LogOut className="size-4" /> {t("manager.signOut")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </>
  );
}

/** Compact avatar button for the public site header. */
export function UserMenu({ viewer, signOut }: { viewer: Viewer; signOut: () => Promise<void> }) {
  const t = useT();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="rounded-full" aria-label={t("manager.account")} />}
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
