import Link from "next/link";
import { Container } from "@/components/container";
import { Pencil, Plus, Search, Trash2, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteSong } from "@/app/(app)/songs/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "My songs" };

type Row = Pick<Song, "id" | "title" | "artist" | "key" | "capo" | "tags" | "is_public" | "updated_at">;

export default async function MySongsPage({ searchParams }: PageProps<"/manage">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const { t } = await getT();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let query = supabase
    .from("songs")
    .select("id, title, artist, key, capo, tags, is_public, updated_at")
    .eq("created_by", user!.id)
    .order("updated_at", { ascending: false });
  if (q) query = query.or(`title.ilike.%${q}%,artist.ilike.%${q}%`);
  const { data: songs } = await query.returns<Row[]>();

  return (
    <Container className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("manager.mySongs")}</h1>
          <p className="text-sm text-muted-foreground">{t(songs?.length === 1 ? "mySongs.count" : "mySongs.countPlural", { n: songs?.length ?? 0 })}</p>
        </div>
        <div className="flex items-center gap-2">
          <form className="relative w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder={t("mySongs.search")} className="pl-8" />
          </form>
          <Button size="sm" nativeButton={false} render={<Link href="/songs/new" />}>
            <Plus className="size-4" /> {t("manager.addSong")}
          </Button>
        </div>
      </div>

      {!songs?.length ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {q ? t("mySongs.noMatch") : t("mySongs.none")}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">{t("col.title")}</th>
                <th className="hidden px-4 py-2.5 font-medium md:table-cell">{t("col.key")}</th>
                <th className="hidden px-4 py-2.5 font-medium lg:table-cell">{t("col.tags")}</th>
                <th className="hidden px-4 py-2.5 font-medium sm:table-cell">{t("col.visibility")}</th>
                <th className="hidden px-4 py-2.5 font-medium md:table-cell">{t("col.updated")}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {songs.map((s) => {
                const remove = deleteSong.bind(null, s.id);
                return (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <Link href={`/songs/${s.id}`} className="font-medium hover:underline">{s.title}</Link>
                      {s.artist && <div className="text-xs text-muted-foreground">{s.artist}</div>}
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {s.key && <Badge variant="secondary" className="font-mono">{s.key}</Badge>}
                      {!!s.capo && <span className="ml-1 text-xs text-muted-foreground">{t("common.capo")} {s.capo}</span>}
                    </td>
                    <td className="hidden px-4 py-3 lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {s.tags?.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        {s.is_public ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                        {s.is_public ? t("vis.public") : t("vis.private")}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                      {new Date(s.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-2 py-2 text-right whitespace-nowrap">
                      <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href={`/songs/${s.id}/edit`} />} aria-label={t("action.edit")}>
                        <Pencil className="size-4" />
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
