import Link from "next/link";
import { Music2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { getViewer } from "@/lib/profile";
import { signOut } from "@/app/auth/actions";
import { getT } from "@/lib/i18n/server";
import { LanguageSwitch } from "@/components/language-switch";

export async function SiteHeader() {
  const viewer = await getViewer();
  const { t } = await getT();

  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:gap-4 sm:px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Music2 className="size-5" />
          acordes
        </Link>
        <nav className="flex items-center gap-0.5 text-sm sm:gap-1">
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/" />}>{t("nav.songs")}</Button>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/setlists" />}>{t("nav.setlists")}</Button>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitch />
          <ThemeToggle />
          {viewer ? (
            <UserMenu viewer={viewer} signOut={signOut} />
          ) : (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/login" />}>
              <LogIn className="size-4" /> {t("nav.signIn")}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
