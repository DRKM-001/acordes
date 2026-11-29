import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { X, Trash2, Plus, Play, Building2, FileDown } from "lucide-react";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { ShareButton } from "@/components/share-button";
import {
  addSongToSetlist,
  removeSongFromSetlist,
  deleteSetlist,
  setSongKeyInSetlist,
  setAllKeysInSetlist,
  setSetlistPublic,
  reorderSetlist,
} from "@/app/(app)/setlists/actions";
import { LinkSharing } from "@/components/link-sharing";
import { WarmPages } from "@/components/warm-setlist";
import { SortableRows } from "@/components/sortable-rows";
import { KeySelect } from "@/components/key-select";
import type { Setlist, SetlistSong, Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/setlists/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: setlist }, { data: rows }] = await Promise.all([
    supabase
      .from("setlists")
      .select("name, event_date")
      .eq("id", id)
      .maybeSingle<Pick<Setlist, "name" | "event_date">>(),
    supabase
      .from("setlist_songs")
      .select("position, key_override, songs(title, key)")
      .eq("setlist_id", id)
      .order("position")
      .returns<
        {
          position: number;
          key_override: string | null;
          songs: { title: string; key: string | null } | null;
        }[]
      >(),
  ]);
  if (!setlist) return { title: "Set list" };
  const songs = (rows ?? []).filter((r) => r.songs);
  const list = songs
    .slice(0, 6)
    .map(
      (r, i) =>
        `${i + 1}. ${r.songs!.title}${(r.key_override ?? r.songs!.key) ? ` (${r.key_override ?? r.songs!.key})` : ""}`,
    )
    .join("  ");
  const more = songs.length > 6 ? `  +${songs.length - 6}` : "";
  const description = `${songs.length} song${songs.length === 1 ? "" : "s"}${setlist.event_date ? ` · ${setlist.event_date}` : ""}${list ? ` — ${list}${more}` : ""}`;
  return {
    title: setlist.name,
    description,
    openGraph: {
      type: "website",
      title: setlist.name,
      description,
      url: `/setlists/${id}`,
    },
    twitter: { card: "summary_large_image", title: setlist.name, description },
  };
}

export default async function SetlistPage({
  params,
}: PageProps<"/setlists/[id]">) {
  const { id } = await params;
  const { t } = await getT();
  const supabase = await createClient();

  const [
    { data: setlist },
    { data: items },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase.from("setlists").select("*").eq("id", id).single<Setlist>(),
    supabase
      .from("setlist_songs")
      .select(
        "setlist_id, song_id, position, key_override, songs(id, title, artist, key, capo)",
      )
      .eq("setlist_id", id)
      .order("position")
      .returns<SetlistSong[]>(),
    supabase.auth.getUser(),
  ]);
  if (!setlist) notFound();
  // Any member of the set list's org can edit it; the creator or an org admin can delete.
  const { data: membership } =
    user && setlist.org_id
      ? await supabase
          .from("org_members")
          .select("role")
          .eq("org_id", setlist.org_id)
          .eq("user_id", user.id)
          .maybeSingle<{ role: string }>()
      : { data: null };
  const isOwner = !!membership || (!!user && user.id === setlist.created_by);
  const canDelete =
    !!user &&
    (user.id === setlist.created_by ||
      membership?.role === "owner" ||
      membership?.role === "admin");
  const { data: org } = setlist.org_id
    ? await supabase
        .from("organizations")
        .select("name, slug")
        .eq("id", setlist.org_id)
        .maybeSingle<{ name: string; slug: string }>()
    : { data: null };

  const inList = new Set((items ?? []).map((i) => i.song_id));
  const { data: allSongs } = isOwner
    ? await supabase
        .from("songs")
        .select("id, title, artist")
        .order("title")
        .returns<Pick<Song, "id" | "title" | "artist">[]>()
    : { data: null };
  const addable = (allSongs ?? []).filter((s) => !inList.has(s.id));

  const add = addSongToSetlist.bind(null, id);
  const remove = deleteSetlist.bind(null, id);
  const setAll = setAllKeysInSetlist.bind(null, id);
  const isMinor = (k: string | null) => !!k && /m$/.test(k) && !/maj/.test(k);

  const warm = (items ?? []).map((_, i) => `/setlists/${id}/play?i=${i + 1}`);
  return (
    <Container>
      <WarmPages urls={warm} />
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span>{setlist.name}</span>
            <ShareButton
              path={`/setlists/${id}`}
              title={setlist.name}
              enable={
                isOwner && !setlist.is_public
                  ? setSetlistPublic.bind(null, id, true)
                  : undefined
              }
            />
            {!!items?.length && (
              <Button
                size="sm"
                className="ml-1"
                nativeButton={false}
                render={<Link href={`/setlists/${id}/play`} />}
              >
                <Play className="size-3.5" /> {t("setlist.play")}
              </Button>
            )}
            {!!items?.length && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                nativeButton={false}
                render={
                  <a
                    href={`/setlists/${id}/print`}
                    target="_blank"
                    rel="noopener"
                  />
                }
                aria-label={t("print.button")}
                title={t("print.save")}
              >
                <FileDown className="size-4" />
              </Button>
            )}
            {canDelete && (
              <form action={remove} className="inline-flex">
                <ConfirmSubmit
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={t("setlist.delete")}
                  message={t("action.deleteConfirm", { title: setlist.name })}
                >
                  <Trash2 className="size-4" />
                </ConfirmSubmit>
              </form>
            )}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {org && (
              <span className="inline-flex items-center gap-1 font-mono text-xs">
                <Building2 className="size-3" /> {org.name}
              </span>
            )}
            {setlist.event_date && (
              <span className="tabular-nums">{setlist.event_date}</span>
            )}
            {setlist.notes && <span>{setlist.notes}</span>}
            {isOwner && (
              <LinkSharing
                isPublic={setlist.is_public}
                toggle={setSetlistPublic.bind(null, id)}
              />
            )}
          </div>
        </div>

        {isOwner && !!items?.length && (
          <form
            action={setAll}
            className="flex items-center justify-end gap-2 font-mono text-xs text-muted-foreground"
          >
            <span>{t("setlist.allKeys")}</span>
            <KeySelect
              value=""
              label={t("setlist.allKeys")}
              className="border-border"
            />
          </form>
        )}

        {!items?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("setlist.noSongs")}
          </div>
        ) : (
          <SortableRows
            className="divide-y font-mono text-[13px]"
            enabled={isOwner}
            onReorder={reorderSetlist.bind(null, id)}
            items={items
              .filter((it) => it.songs)
              .map((it) => {
                const s = it.songs!;
                const removeSong = removeSongFromSetlist.bind(
                  null,
                  id,
                  it.song_id,
                );
                const setKey = setSongKeyInSetlist.bind(null, id, it.song_id);
                return {
                  id: it.song_id,
                  node: (
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/songs/${s.id}`}
                        className="min-w-0 flex-1 truncate hover:underline"
                      >
                        <span className="text-foreground">{s.title}</span>
                        {s.artist && (
                          <span className="text-muted-foreground">
                            {" "}
                            — {s.artist}
                          </span>
                        )}
                      </Link>
                      <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                        {!!s.capo && (
                          <span>
                            {t("common.capo")} {s.capo}
                          </span>
                        )}
                        {isOwner ? (
                          <form action={setKey} className="inline-flex">
                            <KeySelect
                              value={it.key_override ?? ""}
                              original={s.key}
                              minor={isMinor(s.key)}
                              label={t("setlist.songKey")}
                            />
                          </form>
                        ) : (
                          <span className="w-6 text-right font-bold text-chord">
                            {it.key_override ?? s.key ?? ""}
                          </span>
                        )}
                        {it.key_override &&
                          s.key &&
                          it.key_override !== s.key && (
                            <span className="text-[10px] text-muted-foreground/70">
                              ({s.key})
                            </span>
                          )}
                      </span>
                      {isOwner && (
                        <form action={removeSong}>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            type="submit"
                            className="text-muted-foreground"
                            aria-label={t("setlist.remove")}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </form>
                      )}
                    </div>
                  ),
                };
              })}
          />
        )}

        {isOwner && addable.length > 0 && (
          <form
            action={add}
            className="flex items-center gap-2 border-t pt-4 font-mono text-[13px]"
          >
            <Plus className="size-4 text-muted-foreground" />
            <select
              name="song_id"
              className="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-[13px]"
              defaultValue=""
            >
              <option value="" disabled>
                {t("setlist.addSong")}
              </option>
              {addable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                  {s.artist ? ` — ${s.artist}` : ""}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm" variant="outline">
              {t("setlist.add")}
            </Button>
          </form>
        )}
      </div>
    </Container>
  );
}
