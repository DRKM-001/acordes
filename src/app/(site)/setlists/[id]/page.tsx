import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { SubmitButton } from "@/components/submit-button";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Play, Building2 } from "lucide-react";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import {
  addSongIdToSetlist,
  removeSongFromSetlist,
  restoreSongToSetlist,
  moveSetlistTo,
  updateSetlist,
  deleteSetlist,
  setSongKeyInSetlist,
  setAllKeysInSetlist,
  setSetlistPublic,
  reorderSetlist,
} from "@/app/(app)/setlists/actions";
import { LinkSharing } from "@/components/link-sharing";
import { WarmPages } from "@/components/warm-setlist";
import { SortableRows } from "@/components/sortable-rows";
import { PageMenu, AddSheet } from "@/components/page-menu";
import { librarySections } from "@/lib/library/server";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SwipeRow,
  SwipeKeyAction,
  RemoveWithUndo,
} from "@/components/swipe-row";
import { SongPicker } from "@/components/song-picker";
import { KeySelect } from "@/components/key-select";
import type { Setlist, SetlistSong, Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { getMyOrgs } from "@/lib/org/server";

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

  const moveTargets = canDelete
    ? (await getMyOrgs())
        .filter((o) => o.id !== setlist.org_id)
        .map((o) => ({ id: o.id, name: o.name }))
    : [];

  const inList = new Set((items ?? []).map((i) => i.song_id));
  const { data: allSongs } = isOwner
    ? await supabase
        .from("songs")
        .select("id, title, artist, key, created_by, org_id")
        .order("title")
        .returns<
          Pick<
            Song,
            "id" | "title" | "artist" | "key" | "created_by" | "org_id"
          >[]
        >()
    : { data: null };
  const addable = await librarySections(
    supabase,
    user?.id,
    (allSongs ?? []).filter((s) => !inList.has(s.id)),
    { library: t("picker.library"), community: t("picker.community") },
  );

  const remove = deleteSetlist.bind(null, id);
  const setAll = setAllKeysInSetlist.bind(null, id);
  const isMinor = (k: string | null) => !!k && /m$/.test(k) && !/maj/.test(k);

  const warm = (items ?? []).map((_, i) => `/setlists/${id}/play?i=${i + 1}`);
  const editForm = (
    <form action={updateSetlist.bind(null, id)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="sl-name">{t("newSetlist.name")}</Label>
        <Input id="sl-name" name="name" required defaultValue={setlist.name} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sl-date">{t("newSetlist.date")}</Label>
        <Input
          id="sl-date"
          name="event_date"
          type="date"
          defaultValue={setlist.event_date ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="sl-notes">{t("newSetlist.notes")}</Label>
        <Textarea
          id="sl-notes"
          name="notes"
          rows={3}
          defaultValue={setlist.notes ?? ""}
        />
      </div>
      <SubmitButton size="sm" pendingLabel={t("common.saving")}>
        {t("orgPage.save")}
      </SubmitButton>
    </form>
  );
  return (
    <Container>
      <WarmPages urls={warm} />
      <div className="mx-auto max-w-2xl space-y-4">
        <BackLink
          href="/setlists"
          label={t("nav.setlists")}
          className="-mb-2"
        />
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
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
            <span className="ml-auto">
              <PageMenu
                edit={
                  isOwner
                    ? { label: t("setlist.edit"), form: editForm }
                    : undefined
                }
                pdfHref={items?.length ? `/setlists/${id}/print` : null}
                move={
                  moveTargets.length
                    ? {
                        targets: moveTargets,
                        action: moveSetlistTo.bind(null, id),
                      }
                    : undefined
                }
                remove={
                  canDelete
                    ? {
                        label: t("setlist.delete"),
                        confirm: t("action.deleteConfirm", {
                          title: setlist.name,
                        }),
                        action: remove,
                      }
                    : undefined
                }
              />
            </span>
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

        <div className="-mb-2 flex items-center justify-between">
          <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            {t("col.songs")} · {items?.length ?? 0}
          </h2>
          {isOwner && (
            <AddSheet label={t("nav.add")}>
              <SongPicker
                items={addable}
                onPick={addSongIdToSetlist.bind(null, id)}
                placeholder={t("setlist.addSong")}
                emptyText={t("picker.noMatch")}
              />
            </AddSheet>
          )}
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
                const restore = restoreSongToSetlist.bind(
                  null,
                  id,
                  it.song_id,
                  it.position,
                  it.key_override,
                );
                const setKey = setSongKeyInSetlist.bind(null, id, it.song_id);
                const shown = it.key_override ?? s.key ?? "";
                const keyBits = (
                  <>
                    {!!s.capo && (
                      <span>
                        {t("common.capo")} {s.capo}
                      </span>
                    )}
                    {it.key_override && s.key && it.key_override !== s.key && (
                      <span className="text-[10px] text-muted-foreground/70">
                        ({s.key})
                      </span>
                    )}
                  </>
                );
                const title = (
                  <Link
                    href={`/songs/${s.id}`}
                    className="min-w-0 flex-1 truncate py-1 hover:underline"
                  >
                    <span className="text-foreground">{s.title}</span>
                    {s.artist && (
                      <span className="text-muted-foreground">
                        {" "}
                        — {s.artist}
                      </span>
                    )}
                  </Link>
                );
                const removeProps = {
                  remove: removeSong,
                  restore,
                  label: t("row.remove"),
                  removedText: `${t("row.removed")} · ${s.title}`,
                  undoText: t("row.undo"),
                };
                return {
                  id: it.song_id,
                  node: isOwner ? (
                    <SwipeRow
                      actions={
                        <>
                          <SwipeKeyAction
                            action={setKey}
                            value={it.key_override ?? ""}
                            original={s.key}
                            minor={isMinor(s.key)}
                            label={t("row.key")}
                          />
                          <RemoveWithUndo {...removeProps} variant="panel" />
                        </>
                      }
                      inline={
                        <>
                          <span className="flex items-center gap-2 text-xs text-muted-foreground">
                            {keyBits}
                          </span>
                          <form action={setKey} className="inline-flex">
                            <KeySelect
                              value={it.key_override ?? ""}
                              original={s.key}
                              minor={isMinor(s.key)}
                              label={t("setlist.songKey")}
                            />
                          </form>
                          <RemoveWithUndo {...removeProps} variant="icon" />
                        </>
                      }
                    >
                      <div className="flex items-center gap-3">
                        {title}
                        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground [@media(hover:hover)]:hidden">
                          {keyBits}
                          <span className="w-6 text-right font-bold text-chord">
                            {shown}
                          </span>
                        </span>
                      </div>
                    </SwipeRow>
                  ) : (
                    <div className="flex items-center gap-3">
                      {title}
                      <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        {keyBits}
                        <span className="w-6 text-right font-bold text-chord">
                          {shown}
                        </span>
                      </span>
                    </div>
                  ),
                };
              })}
          />
        )}
      </div>
    </Container>
  );
}
