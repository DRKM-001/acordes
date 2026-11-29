import Link from "next/link";
import { Music2, LayoutDashboard, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Music2 className="size-5" />
          acordes
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/" />}>Songs</Button>
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/setlists" />}>Set lists</Button>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {user ? (
            <Button size="sm" nativeButton={false} render={<Link href="/manage" />}>
              <LayoutDashboard className="size-4" /> Manage
            </Button>
          ) : (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/login" />}>
              <LogIn className="size-4" /> Sign in
            </Button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
