import Link from "next/link";
import { Container } from "@/components/container";
import { CalendarDays, Plus, Trash2, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteSetlist } from "@/app/(app)/setlists/actions";
import { Button } from "@/components/ui/button";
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
          <p className="text-sm text-muted-foreground">{t(setlists?.length === 1 ? "mySetlists.count" : "mySetlists.countPlural", { n: setlists?.length ?? 0 })}</p>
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
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t("col.name")}</th>
                <th className="hidden px-4 py-2.5 font-medium sm:table-cell">{t("col.date")}</th>
                <th className="hidden px-4 py-2.5 font-medium md:table-cell">{t("col.songs")}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {setlists.map((s) => {
                const remove = deleteSetlist.bind(null, s.id);
                const count = s.setlist_songs?.[0]?.count ?? 0;
                return (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link href={`/setlists/${s.id}`} className="font-medium hover:underline">{s.name}</Link>
                      {s.notes && <div className="truncate text-xs text-muted-foreground">{s.notes}</div>}
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                      {s.event_date && (
                        <span className="inline-flex items-center gap-1.5 text-xs"><CalendarDays className="size-3.5" /> {s.event_date}</span>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{count}</td>
                    <td className="px-2 py-2 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href={`/setlists/${s.id}`} />} aria-label={t("action.open")}>
                        <ExternalLink className="size-4" />
                      </Button>
                      <form action={remove} className="inline">
                        <Button variant="ghost" size="icon-sm" type="submit" className="text-destructive" aria-label={t("action.delete")}>
                          <Trash2 className="size-4" />
                        </Button>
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
