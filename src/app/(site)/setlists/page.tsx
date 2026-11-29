import { Container } from "@/components/container";
import Link from "next/link";
import { Plus, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Set lists" };

export default async function SetlistsPage() {
  const { t } = await getT();
  const supabase = await createClient();
  const { data: setlists } = await supabase
    .from("setlists")
    .select("id, name, event_date, notes")
    .order("event_date", { ascending: false, nullsFirst: false })
    .returns<Pick<Setlist, "id" | "name" | "event_date" | "notes">[]>();

  return (
    <Container>
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("setlists.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("setlists.subtitle")}</p>
        </div>
        <Button size="sm" nativeButton={false} render={<Link href="/setlists/new" />}>
          <Plus className="size-4" /> {t("setlists.new")}
        </Button>
      </div>

      {!setlists?.length ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {t("setlists.none")}
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {setlists.map((s) => (
            <li key={s.id}>
              <Link href={`/setlists/${s.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{s.name}</div>
                  {s.notes && <div className="truncate text-sm text-muted-foreground">{s.notes}</div>}
                </div>
                {s.event_date && (
                  <div className="flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="size-4" /> {s.event_date}
                  </div>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
    </Container>
  );
}
