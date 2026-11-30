import Link from "next/link";
import { LogIn, Plus } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { getViewer } from "@/lib/profile";
import { getMyOrgs, getCurrentOrg } from "@/lib/org/server";
import { signOut } from "@/app/auth/actions";
import { getT } from "@/lib/i18n/server";
import { PrefsMenu } from "@/components/prefs-menu";

export async function SiteHeader() {
  const viewer = await getViewer();
  const { t } = await getT();
  const orgs = viewer ? await getMyOrgs() : [];
  const current = viewer ? await getCurrentOrg(orgs) : null;

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:gap-4 sm:px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <BrandMark className="size-6" />
          acordes
        </Link>
        <nav className="hidden items-center gap-1 text-sm sm:flex">
          {viewer && (
            <>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/" />}>{t("nav.songs")}</Button>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/artists" />}>{t("nav.artists")}</Button>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/setlists" />}>{t("nav.setlists")}</Button>
              <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/events" />}>{t("nav.events")}</Button>
            </>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          {viewer ? (
            <>
              <Button variant="outline" size="sm" className="h-8 gap-1 px-2.5" nativeButton={false} render={<Link href="/songs/new" />}>
                <Plus className="size-4" /> {t("nav.add")}
              </Button>
              <UserMenu viewer={viewer} signOut={signOut} org={{ orgs, current }} />
            </>
          ) : (
            <>
              <PrefsMenu />
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground"
                nativeButton={false}
                render={<Link href="/login" />}
                aria-label={t("nav.signIn")}
                title={t("nav.signIn")}
              >
                <LogIn className="size-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
