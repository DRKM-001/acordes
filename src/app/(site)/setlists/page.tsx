import Link from "next/link";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Set lists" };

type Row = Pick<Setlist, "id" | "name" | "event_date" | "notes"> & { setlist_songs: { count: number }[] };

export default async function SetlistsPage() {
  const { t } = await getT();
  const supabase = await createClient();
  const { data: setlists } = await supabase
    .from("setlists")
    .select("id, name, event_date, notes, setlist_songs(count)")
    .order("event_date", { ascending: false, nullsFirst: false })
    .returns<Row[]>();

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("setlists.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("setlists.subtitle")}</p>
        </div>

        {!setlists?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("setlists.none")}
          </div>
        ) : (
          <ol className="divide-y font-mono text-[13px]">
            {setlists.map((s, i) => {
              const count = s.setlist_songs?.[0]?.count ?? 0;
              return (
                <li key={s.id}>
                  <Link href={`/setlists/${s.id}`} className="flex items-baseline gap-3 px-2 py-1.5 transition-colors hover:bg-muted/50">
                    <span className="w-6 shrink-0 text-right text-muted-foreground/60 tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="text-foreground">{s.name}</span>
                      {s.notes && <span className="text-muted-foreground"> — {s.notes}</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-4 text-xs text-muted-foreground">
                      <span>{count} {count === 1 ? t("col.song") : t("col.songs").toLowerCase()}</span>
                      {s.event_date && <span className="tabular-nums">{s.event_date}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Container>
  );
}
