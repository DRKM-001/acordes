import { SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        acordes · built by DRKM Systems
      </footer>
    </div>
  );
}
