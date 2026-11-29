import Link from "next/link";
import { Container } from "@/components/container";
import { CalendarDays, Plus, Trash2, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteSetlist } from "@/app/(app)/setlists/actions";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "My set lists" };

type Row = Pick<Setlist, "id" | "name" | "event_date" | "notes" | "is_public"> & { setlist_songs: { count: number }[] };

export default async function MySetlistsPage() {
  const { t } = await getT();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: setlists } = await supabase
    .from("setlists")
    .select("id, name, event_date, notes, is_public, setlist_songs(count)")
    .eq("created_by", user!.id)
    .order("event_date", { ascending: false, nullsFirst: false })
    .returns<Row[]>();

  return (
    <Container className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("manager.mySetlists")}</h1>
          <p className="font-mono text-xs text-muted-foreground">{t(setlists?.length === 1 ? "mySetlists.count" : "mySetlists.countPlural", { n: setlists?.length ?? 0 })}</p>
        </div>
        <Button size="sm" nativeButton={false} render={<Link href="/setlists/new" />}>
          <Plus className="size-4" /> {t("manager.newSetlist")}
        </Button>
      </div>

      {!setlists?.length ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {t("mySetlists.none")}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full font-mono text-[13px]">
            <thead className="bg-muted/40 text-left text-[10.5px] font-semibold tracking-[0.14em] uppercase text-section">
              <tr>
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-3 py-2 font-semibold">{t("col.name")}</th>
                <th className="hidden px-3 py-2 font-semibold sm:table-cell">{t("col.date")}</th>
                <th className="hidden px-3 py-2 font-semibold md:table-cell">{t("col.songs")}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {setlists.map((s, i) => {
                const remove = deleteSetlist.bind(null, s.id);
                const count = s.setlist_songs?.[0]?.count ?? 0;
                return (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="px-3 py-1.5 text-right text-muted-foreground/60 tabular-nums">{i + 1}</td>
                    <td className="px-3 py-1.5">
                      <Link href={`/setlists/${s.id}`} className="hover:underline">
                        <span className="text-foreground">{s.name}</span>
                        {s.notes && <span className="text-muted-foreground"> — {s.notes}</span>}
                      </Link>
                    </td>
                    <td className="hidden px-3 py-1.5 text-xs text-muted-foreground tabular-nums sm:table-cell">
                      {s.event_date && (
                        <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" /> {s.event_date}</span>
                      )}
                    </td>
                    <td className="hidden px-3 py-1.5 text-xs text-muted-foreground md:table-cell">{count}</td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon-xs" className="text-muted-foreground hover:text-foreground" nativeButton={false} render={<Link href={`/setlists/${s.id}`} />} aria-label={t("action.open")}>
                        <ExternalLink className="size-3.5" />
                      </Button>
                      <form action={remove} className="inline">
                        <ConfirmSubmit variant="ghost" size="icon-xs" className="text-muted-foreground hover:text-destructive" aria-label={t("action.delete")} message={t("action.deleteConfirm", { title: s.name })}>
                          <Trash2 className="size-3.5" />
                        </ConfirmSubmit>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Container>
  );
}
