import Link from "next/link";
import { Plus, CalendarDays, ListMusic } from "lucide-react";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Set lists" };

type Row = Pick<Setlist, "id" | "name" | "event_date" | "notes"> & {
  setlist_songs: { count: number }[];
};

export default async function SetlistsPage() {
  const { t } = await getT();
  const supabase = await createClient();
  const [{ data: setlists }, { data: { user } }] = await Promise.all([
    supabase
      .from("setlists")
      .select("id, name, event_date, notes, setlist_songs(count)")
      .order("event_date", { ascending: false, nullsFirst: false })
      .returns<Row[]>(),
    supabase.auth.getUser(),
  ]);

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("setlists.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("setlists.subtitle")}</p>
          </div>
          {user && (
            <Button size="sm" nativeButton={false} render={<Link href="/setlists/new" />}>
              <Plus className="size-4" /> {t("setlists.new")}
            </Button>
          )}
        </div>

        {!setlists?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("setlists.none")}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {setlists.map((s) => {
              const count = s.setlist_songs?.[0]?.count ?? 0;
              return (
                <li key={s.id}>
                  <Link
                    href={`/setlists/${s.id}`}
                    className="flex h-full flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold tracking-tight">{s.name}</div>
                      {s.notes && <div className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{s.notes}</div>}
                    </div>
                    <div className="mt-auto flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <ListMusic className="size-3.5" /> {count} {count === 1 ? t("col.song") : t("col.songs").toLowerCase()}
                      </span>
                      {s.event_date && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <CalendarDays className="size-3.5" /> {s.event_date}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Container>
  );
}
