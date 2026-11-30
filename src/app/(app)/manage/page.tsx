import Link from "next/link";
import { Container } from "@/components/container";
import { Pencil, Plus, Search, Trash2, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deleteSong } from "@/app/(app)/songs/actions";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Input } from "@/components/ui/input";
import type { Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "My songs" };

type Row = Pick<
  Song,
  | "id"
  | "title"
  | "artist"
  | "key"
  | "capo"
  | "tags"
  | "is_public"
  | "updated_at"
>;

export default async function MySongsPage({
  searchParams,
}: PageProps<"/manage">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const { t } = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("manager.mySongs")}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {t(songs?.length === 1 ? "mySongs.count" : "mySongs.countPlural", {
              n: songs?.length ?? 0,
            })}
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 text-muted-foreground"
            nativeButton={false}
            render={<Link href="/manage/duplicates" />}
          >
            {t("manager.duplicates")}
          </Button>
          <form className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={q}
              placeholder={t("mySongs.search")}
              className="h-8 pl-8 text-sm"
            />
          </form>
          <Button
            size="sm"
            className="size-8 shrink-0 px-0 sm:w-auto sm:px-2.5"
            nativeButton={false}
            render={<Link href="/songs/new" />}
            aria-label={t("manager.addSong")}
            title={t("manager.addSong")}
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">{t("manager.addSong")}</span>
          </Button>
        </div>
      </div>

      {!songs?.length ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {q ? t("mySongs.noMatch") : t("mySongs.none")}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full font-mono text-[13px]">
            <thead className="bg-muted/40 text-left text-[10.5px] font-semibold tracking-[0.14em] uppercase text-section">
              <tr>
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-3 py-2 font-semibold">{t("col.title")}</th>
                <th className="hidden px-3 py-2 font-semibold md:table-cell">
                  {t("col.key")}
                </th>
                <th className="hidden px-3 py-2 font-semibold lg:table-cell">
                  {t("col.tags")}
                </th>
                <th className="hidden px-3 py-2 font-semibold sm:table-cell">
                  {t("col.visibility")}
                </th>
                <th className="hidden px-3 py-2 font-semibold md:table-cell">
                  {t("col.updated")}
                </th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {songs.map((s, i) => {
                const remove = deleteSong.bind(null, s.id);
                return (
                  <tr key={s.id} className="hover:bg-muted/30">
                    <td className="px-3 py-1.5 text-right text-muted-foreground/60 tabular-nums">
                      {i + 1}
                    </td>
                    <td className="px-3 py-1.5">
                      <Link href={`/songs/${s.id}`} className="hover:underline">
                        <span className="text-foreground">{s.title}</span>
                        {s.artist && (
                          <span className="text-muted-foreground">
                            {" "}
                            — {s.artist}
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="hidden px-3 py-1.5 whitespace-nowrap md:table-cell">
                      <span className="font-bold text-chord">
                        {s.key ?? ""}
                      </span>
                      {!!s.capo && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          {t("common.capo")} {s.capo}
                        </span>
                      )}
                    </td>
                    <td className="hidden px-3 py-1.5 lg:table-cell">
                      <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground/80">
                        {s.tags?.map((tag) => (
                          <span key={tag}>#{tag}</span>
                        ))}
                      </span>
                    </td>
                    <td className="hidden px-3 py-1.5 text-muted-foreground sm:table-cell">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        {s.is_public ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <EyeOff className="size-3.5" />
                        )}
                        {s.is_public ? t("vis.public") : t("vis.private")}
                      </span>
                    </td>
                    <td className="hidden px-3 py-1.5 text-xs text-muted-foreground tabular-nums md:table-cell">
                      {new Date(s.updated_at).toISOString().slice(0, 10)}
                    </td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="text-muted-foreground hover:text-foreground"
                        nativeButton={false}
                        render={<Link href={`/songs/${s.id}/edit`} />}
                        aria-label={t("action.edit")}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <form action={remove} className="inline">
                        <ConfirmSubmit
                          variant="ghost"
                          size="icon-xs"
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={t("action.delete")}
                          message={t("action.deleteConfirm", {
                            title: s.title,
                          })}
                        >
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
