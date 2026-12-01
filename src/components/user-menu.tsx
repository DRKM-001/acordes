"use client";

import Link from "next/link";
import { Fragment, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  Library,
  Plus,
  MicVocal,
  ListPlus,
  LogOut,
  Settings,
  ChevronsUpDownIcon,
  X,
  Check,
  Building2,
  Music2,
  ListMusic,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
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
import type { Organization, OrgRole } from "@/lib/types";
import { switchOrg } from "@/lib/org/actions";
import { useT } from "@/lib/i18n/client";
import { PrefsRows } from "@/components/prefs-rows";

export function UserAvatar({
  viewer,
  className,
}: {
  viewer: Viewer;
  className?: string;
}) {
  return (
    <Avatar className={className}>
      {viewer.avatarUrl && (
        <AvatarImage src={viewer.avatarUrl} alt={viewer.name} />
      )}
      <AvatarFallback className="text-xs">
        {initials(viewer.name)}
      </AvatarFallback>
    </Avatar>
  );
}

export type OrgCtx = {
  orgs: (Organization & { role: OrgRole })[];
  current: (Organization & { role: OrgRole }) | null;
};

function MenuItems({
  viewer,
  signOut,
  org,
}: {
  viewer: Viewer;
  signOut: () => Promise<void>;
  org?: OrgCtx;
}) {
  const t = useT();
  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuItem
          render={<Link href="/manage/settings" />}
          className="flex-col items-start gap-0"
        >
          <div className="w-full truncate text-sm font-medium">
            {viewer.name}
          </div>
          {viewer.email && (
            <div className="w-full truncate text-xs text-muted-foreground">
              {viewer.email}
            </div>
          )}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup className="sm:hidden">
        <DropdownMenuItem render={<Link href="/" />}>
          <Music2 className="size-4" /> {t("nav.songs")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/setlists" />}>
          <ListMusic className="size-4" /> {t("nav.setlists")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/events" />}>
          <CalendarDays className="size-4" /> {t("nav.events")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator className="sm:hidden" />
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/manage" />}>
          <Library className="size-4" /> {t("manager.mySongs")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      {org && (
        <>
          <DropdownMenuGroup>
            {orgSections(org.orgs, t).map(([label, list]) => (
              <Fragment key={label}>
                <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                  {label}
                </DropdownMenuLabel>
                {list.map((o) => (
                  <DropdownMenuItem
                    key={o.id}
                    onClick={() => void switchOrg(o.slug, `/org/${o.slug}`)}
                  >
                    <OrgGlyph url={o.avatar_url} className="size-4" />
                    <span className="flex-1 truncate">{o.name}</span>
                    {org.current?.id === o.id && <Check className="size-4" />}
                  </DropdownMenuItem>
                ))}
              </Fragment>
            ))}
            <DropdownMenuItem render={<Link href="/org/new" />}>
              <Plus className="size-4" /> {t("org.new")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/org/new?kind=artist" />}>
              <MicVocal className="size-4" /> {t("org.newArtist")}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuGroup>
        <DropdownMenuItem render={<Link href="/songs/new" />}>
          <Plus className="size-4" /> {t("manager.addSong")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/setlists/new" />}>
          <ListPlus className="size-4" /> {t("manager.newSetlist")}
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <PrefsRows />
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

const MQ = "(max-width: 639px)";
const subscribeMQ = (cb: () => void) => {
  const m = window.matchMedia(MQ);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
function useIsMobile() {
  return useSyncExternalStore(
    subscribeMQ,
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

/** Right-side slide-out drawer used on phones instead of the dropdown. */
function UserDrawer({
  viewer,
  signOut,
  org,
}: {
  viewer: Viewer;
  signOut: () => Promise<void>;
  org?: OrgCtx;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  // Keep the page from scrolling behind the drawer.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const row =
    "flex h-12 items-center gap-3 px-4 text-[15px] active:bg-muted/60";

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full"
        aria-label={t("manager.account")}
        onClick={() => setOpen(true)}
      >
        <UserAvatar viewer={viewer} className="size-7" />
      </Button>
      {open &&
        createPortal(
          <>
            <button
              type="button"
              aria-label={t("filter.close")}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            />
            <aside
              role="dialog"
              aria-modal="true"
              className={cn(
                "fixed inset-y-0 right-0 z-50 flex w-[82vw] max-w-xs flex-col border-l bg-background shadow-2xl",
                "animate-drawer-in",
              )}
              style={{
                paddingTop: "env(safe-area-inset-top)",
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
            >
              <div className="flex items-center gap-3 px-4 py-4">
                {/* Your photo + name → your profile settings */}
                <Link
                  href="/manage/settings"
                  onClick={close}
                  className="-m-1.5 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 active:bg-muted"
                >
                  <UserAvatar viewer={viewer} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">
                      {viewer.name}
                    </div>
                    {viewer.email && (
                      <div className="truncate text-xs text-muted-foreground">
                        {viewer.email}
                      </div>
                    )}
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t("filter.close")}
                  className="-mr-1 p-1 text-muted-foreground"
                >
                  <X className="size-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-1">
                <Link href="/" className={row} onClick={close}>
                  <Music2 className="size-5 text-muted-foreground" />{" "}
                  {t("nav.songs")}
                </Link>
                <Link href="/setlists" className={row} onClick={close}>
                  <ListMusic className="size-5 text-muted-foreground" />{" "}
                  {t("nav.setlists")}
                </Link>
                <Link href="/events" className={row} onClick={close}>
                  <CalendarDays className="size-5 text-muted-foreground" />{" "}
                  {t("nav.events")}
                </Link>
                <div className="my-1 border-t" />
                <Link href="/manage" className={row} onClick={close}>
                  <Library className="size-5 text-muted-foreground" />{" "}
                  {t("manager.mySongs")}
                </Link>
                {org && (
                  <>
                    <div className="my-1 border-t" />
                    {orgSections(org.orgs, t).map(([label, list]) => (
                      <Fragment key={label}>
                        <div className="px-4 pt-2 pb-1 font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                          {label}
                        </div>
                        {list.map((o) => (
                          <button
                            key={o.id}
                            type="button"
                            onClick={() => {
                              close();
                              void switchOrg(o.slug, `/org/${o.slug}`);
                            }}
                            className={cn(row, "w-full text-left")}
                          >
                            <OrgGlyph
                              url={o.avatar_url}
                              className="size-5 text-muted-foreground"
                            />
                            <span className="flex-1 truncate">{o.name}</span>
                            {org.current?.id === o.id && (
                              <Check className="size-4" />
                            )}
                          </button>
                        ))}
                      </Fragment>
                    ))}
                    <Link href="/org/new" className={row} onClick={close}>
                      <Plus className="size-5 text-muted-foreground" />{" "}
                      {t("org.new")}
                    </Link>
                    <Link
                      href="/org/new?kind=artist"
                      className={row}
                      onClick={close}
                    >
                      <MicVocal className="size-5 text-muted-foreground" />{" "}
                      {t("org.newArtist")}
                    </Link>
                  </>
                )}
                <div className="my-1 border-t" />
                <Link href="/songs/new" className={row} onClick={close}>
                  <Plus className="size-5 text-muted-foreground" />{" "}
                  {t("manager.addSong")}
                </Link>
                <Link href="/setlists/new" className={row} onClick={close}>
                  <ListPlus className="size-5 text-muted-foreground" />{" "}
                  {t("manager.newSetlist")}
                </Link>
                <div className="my-1 border-t" />
                <div className="px-2 py-1 [&_.text-sm]:text-[15px] [&>div>div]:h-12 [&>div>div]:px-2">
                  <PrefsRows />
                </div>
                <div className="my-1 border-t" />
                <Link href="/manage/settings" className={row} onClick={close}>
                  <Settings className="size-5 text-muted-foreground" />{" "}
                  {t("manager.settings")}
                </Link>
              </nav>
              <div className="border-t">
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className={cn(row, "w-full")}
                >
                  <LogOut className="size-5 text-muted-foreground" />{" "}
                  {t("manager.signOut")}
                </button>
              </div>
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}

/** Compact avatar button for the public site header. */
export function UserMenu({
  viewer,
  signOut,
  org,
}: {
  viewer: Viewer;
  signOut: () => Promise<void>;
  org?: OrgCtx;
}) {
  const t = useT();
  const mobile = useIsMobile();
  if (mobile) return <UserDrawer viewer={viewer} signOut={signOut} org={org} />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label={t("manager.account")}
          />
        }
      >
        <UserAvatar viewer={viewer} className="size-7" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <MenuItems viewer={viewer} signOut={signOut} org={org} />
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
          {viewer.email && (
            <span className="truncate text-xs text-muted-foreground">
              {viewer.email}
            </span>
          )}
        </div>
        <ChevronsUpDownIcon className="ml-auto size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-(--anchor-width) min-w-56 rounded-lg"
        side={side}
        align="end"
        sideOffset={4}
      >
        <MenuItems viewer={viewer} signOut={signOut} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function OrgGlyph({
  url,
  className,
}: {
  url?: string | null;
  className?: string;
}) {
  if (!url) return <Building2 className={className} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={cn(className, "rounded object-cover")} />
  );
}

/** Menu sections: groups first, then artist profiles (labelled only when there are artists). */
function orgSections<O extends { kind?: string; is_personal?: boolean }>(
  all: O[],
  t: (k: "org.label" | "org.groups" | "org.artists") => string,
): [string, O[]][] {
  // Your personal space isn't listed: your photo at the top of the menu is "you".
  const orgs = all.filter((o) => !o.is_personal);
  const groups = orgs.filter((o) => o.kind !== "artist");
  const artists = orgs.filter((o) => o.kind === "artist");
  if (!artists.length) return [[t("org.label"), groups]];
  return [
    ...(groups.length ? [[t("org.groups"), groups] as [string, O[]]] : []),
    [t("org.artists"), artists],
  ];
}
