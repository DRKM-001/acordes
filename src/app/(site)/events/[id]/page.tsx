import Link from "next/link";
import { getTz } from "@/lib/tz-server";
import { partsInTz } from "@/lib/tz";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  X,
  Trash2,
  Play,
  Building2,
  CalendarDays,
  MapPin,
  ListMusic,
  Music2,
  FileDown,
} from "lucide-react";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { ShareButton } from "@/components/share-button";
import { LinkSharing } from "@/components/link-sharing";
import { WarmPages } from "@/components/warm-setlist";
import { SortableRows } from "@/components/sortable-rows";
import { SongPicker } from "@/components/song-picker";
import { KeySelect } from "@/components/key-select";
import { EventFields } from "@/components/event-fields";
import {
  addSetlistIdToEvent,
  addSongIdToEvent,
  deleteEvent,
  reorderEvent,
  removeEventItem,
  setEventItemKey,
  setEventPublic,
  updateEvent,
} from "@/app/(app)/events/actions";
import { formatWhen } from "@/lib/events";
import { getT } from "@/lib/i18n/server";
import type { Event, Song } from "@/lib/types";

type Item = {
  id: string;
  position: number;
  key_override: string | null;
  songs: Pick<Song, "id" | "title" | "artist" | "key" | "capo"> | null;
  setlists: {
    id: string;
    name: string;
    setlist_songs: {
      position: number;
      key_override: string | null;
      songs: { title: string; key: string | null } | null;
    }[];
  } | null;
};

export async function generateMetadata({
  params,
}: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("events")
    .select("name, starts_at, place")
    .eq("id", id)
    .maybeSingle<Pick<Event, "name" | "starts_at" | "place">>();
  if (!e) return { title: "Event" };
  const description = [formatWhen(e.starts_at, "en"), e.place]
    .filter(Boolean)
    .join(" · ");
  return {
    title: e.name,
    description,
    openGraph: {
      type: "website",
      title: e.name,
      description,
      url: `/events/${id}`,
    },
    twitter: { card: "summary_large_image", title: e.name, description },
  };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const { t, locale } = await getT();
  const tz = await getTz();
  const supabase = await createClient();
  const [
    { data: event },
    { data: items },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle<Event>(),
    supabase
      .from("event_items")
      .select(
        "id, position, key_override, songs(id, title, artist, key, capo), setlists(id, name, setlist_songs(position, key_override, songs(title, key)))",
      )
      .eq("event_id", id)
      .order("position")
      .returns<Item[]>(),
    supabase.auth.getUser(),
  ]);
  if (!event) notFound();

  const { data: membership } = user
    ? await supabase
        .from("org_members")
        .select("role")
        .eq("org_id", event.org_id)
        .eq("user_id", user.id)
        .maybeSingle<{ role: string }>()
    : { data: null };
  const canEdit = !!membership;
  const canDelete =
    !!user &&
    (user.id === event.created_by ||
      membership?.role === "owner" ||
      membership?.role === "admin");
  const { data: org } = await supabase
    .from("organizations")
    .select("name, slug")
    .eq("id", event.org_id)
    .maybeSingle<{ name: string; slug: string }>();

  const [{ data: setlists }, { data: songs }] = canEdit
    ? await Promise.all([
        supabase
          .from("setlists")
          .select("id, name")
          .eq("org_id", event.org_id)
          .order("name")
          .returns<{ id: string; name: string }[]>(),
        supabase
          .from("songs")
          .select("id, title, artist, key")
          .order("title")
          .returns<Pick<Song, "id" | "title" | "artist" | "key">[]>(),
      ])
    : [{ data: null }, { data: null }];

  const list = items ?? [];
  const songCount = list.reduce(
    (n, it) => n + (it.songs ? 1 : (it.setlists?.setlist_songs.length ?? 0)),
    0,
  );
  const isMinor = (k: string | null) => !!k && /m$/.test(k) && !/maj/.test(k);

  const warm = Array.from(
    { length: songCount },
    (_, i) => `/events/${id}/play?i=${i + 1}`,
  );
  return (
    <Container>
      <WarmPages urls={warm} />
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">
            <span>{event.name}</span>
            <ShareButton
              path={`/events/${id}`}
              title={event.name}
              enable={
                canEdit && !event.is_public
                  ? setEventPublic.bind(null, id, true)
                  : undefined
              }
            />
            {songCount > 0 && (
              <Button
                size="sm"
                className="ml-1"
                nativeButton={false}
                render={<Link href={`/events/${id}/play`} />}
              >
                <Play className="size-3.5" /> {t("events.play")}
              </Button>
            )}
            {songCount > 0 && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                nativeButton={false}
                render={
                  <a
                    href={`/events/${id}/print`}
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
              <form action={deleteEvent.bind(null, id)} className="inline-flex">
                <ConfirmSubmit
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={t("events.delete")}
                  message={t("action.deleteConfirm", { title: event.name })}
                >
                  <Trash2 className="size-4" />
                </ConfirmSubmit>
              </form>
            )}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
            {org && (
              <span className="inline-flex items-center gap-1">
                <Building2 className="size-3" /> {org.name}
              </span>
            )}
            {event.starts_at && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <CalendarDays className="size-3" />{" "}
                {formatWhen(event.starts_at, locale, tz)}
              </span>
            )}
            {event.place && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" /> {event.place}
              </span>
            )}
            {canEdit && (
              <LinkSharing
                isPublic={event.is_public}
                toggle={setEventPublic.bind(null, id)}
              />
            )}
          </div>
          {event.notes && (
            <p className="mt-2 text-sm text-muted-foreground">{event.notes}</p>
          )}
        </div>

        {/* Program */}
        {!list.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("events.empty")}
          </div>
        ) : (
          <SortableRows
            className="divide-y rounded-lg border font-mono text-[13px]"
            enabled={canEdit}
            onReorder={reorderEvent.bind(null, id)}
            items={list.map((it) => ({
              id: it.id,
              node: (
                <div>
                  <div className="flex items-center gap-3">
                    {it.setlists ? (
                      <Link
                        href={`/setlists/${it.setlists.id}`}
                        className="inline-flex min-w-0 flex-1 items-center gap-2 truncate hover:underline"
                      >
                        <ListMusic className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate text-foreground">
                          {it.setlists.name}
                        </span>
                        <span className="text-muted-foreground">
                          · {it.setlists.setlist_songs.length}
                        </span>
                      </Link>
                    ) : it.songs ? (
                      <Link
                        href={`/songs/${it.songs.id}`}
                        className="inline-flex min-w-0 flex-1 items-center gap-2 truncate hover:underline"
                      >
                        <Music2 className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate text-foreground">
                          {it.songs.title}
                        </span>
                        {it.songs.artist && (
                          <span className="truncate text-muted-foreground">
                            — {it.songs.artist}
                          </span>
                        )}
                      </Link>
                    ) : null}
                    {it.songs &&
                      (canEdit ? (
                        <form
                          action={setEventItemKey.bind(null, id, it.id)}
                          className="inline-flex"
                        >
                          <KeySelect
                            value={it.key_override ?? ""}
                            original={it.songs.key}
                            minor={isMinor(it.songs.key)}
                            label={t("setlist.songKey")}
                          />
                        </form>
                      ) : (
                        <span className="w-6 text-right text-xs font-bold text-chord">
                          {it.key_override ?? it.songs.key ?? ""}
                        </span>
                      ))}
                    {canEdit && (
                      <span className="flex shrink-0 items-center">
                        <form action={removeEventItem.bind(null, id, it.id)}>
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
                      </span>
                    )}
                  </div>
                  {it.setlists && it.setlists.setlist_songs.length > 0 && (
                    <ol className="mt-1 mb-1 ml-6 space-y-0.5 text-[11.5px] text-muted-foreground">
                      {[...it.setlists.setlist_songs]
                        .sort((a, b) => a.position - b.position)
                        .map(
                          (r, j) =>
                            r.songs && (
                              <li key={j} className="flex items-baseline gap-2">
                                <span className="w-4 shrink-0 text-right opacity-60 tabular-nums">
                                  {j + 1}
                                </span>
                                <span className="min-w-0 flex-1 truncate">
                                  {r.songs.title}
                                </span>
                                <span className="font-bold text-chord">
                                  {r.key_override ?? r.songs.key ?? ""}
                                </span>
                              </li>
                            ),
                        )}
                    </ol>
                  )}
                </div>
              ),
            }))}
          />
        )}

        {canEdit && (
          <div className="grid gap-2 sm:grid-cols-2">
            <SongPicker
              items={(setlists ?? []).map((s) => ({ id: s.id, title: s.name }))}
              onPick={addSetlistIdToEvent.bind(null, id)}
              placeholder={t("events.addSetlist")}
              emptyText={t("picker.noMatch")}
            />
            <SongPicker
              items={songs ?? []}
              onPick={addSongIdToEvent.bind(null, id)}
              placeholder={t("events.addSong")}
              emptyText={t("picker.noMatch")}
            />
          </div>
        )}

        {canEdit && (
          <details className="rounded-lg border p-4">
            <summary className="cursor-pointer font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              {t("events.edit")}
            </summary>
            <form
              action={updateEvent.bind(null, id)}
              className="mt-4 space-y-4"
            >
              <EventFields
                defaults={{
                  name: event.name,
                  date: event.starts_at
                    ? partsInTz(event.starts_at, tz).date
                    : "",
                  time:
                    event.starts_at &&
                    partsInTz(event.starts_at, tz).time !== "00:00"
                      ? partsInTz(event.starts_at, tz).time
                      : "",
                  place: event.place,
                  notes: event.notes,
                }}
              />
              <Button type="submit" size="sm">
                {t("orgPage.save")}
              </Button>
            </form>
          </details>
        )}
      </div>
    </Container>
  );
}
