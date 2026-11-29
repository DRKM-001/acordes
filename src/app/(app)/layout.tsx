import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { ManagerNav } from "@/components/manager-nav";
import { getViewer } from "@/lib/profile";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/manage");

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <ManagerNav />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
