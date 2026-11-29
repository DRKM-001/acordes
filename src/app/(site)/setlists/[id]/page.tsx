import { Container } from "@/components/container";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X, CalendarDays } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { addSongToSetlist, removeSongFromSetlist, deleteSetlist } from "@/app/(app)/setlists/actions";
import type { Setlist, SetlistSong, Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export default async function SetlistPage({ params }: PageProps<"/setlists/[id]">) {
  const { id } = await params;
  const { t } = await getT();
  const supabase = await createClient();

  const [{ data: setlist }, { data: items }, { data: { user } }] = await Promise.all([
    supabase.from("setlists").select("*").eq("id", id).single<Setlist>(),
    supabase
      .from("setlist_songs")
      .select("setlist_id, song_id, position, key_override, songs(id, title, artist, key, capo)")
      .eq("setlist_id", id)
      .order("position")
      .returns<SetlistSong[]>(),
    supabase.auth.getUser(),
  ]);
  if (!setlist) notFound();
  const isOwner = user && user.id === setlist.created_by;

  const inList = new Set((items ?? []).map((i) => i.song_id));
  const { data: allSongs } = isOwner
    ? await supabase.from("songs").select("id, title, artist").order("title").returns<Pick<Song, "id" | "title" | "artist">[]>()
    : { data: null };
  const addable = (allSongs ?? []).filter((s) => !inList.has(s.id));

  const add = addSongToSetlist.bind(null, id);
  const remove = deleteSetlist.bind(null, id);

  return (
    <Container>
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{setlist.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {setlist.event_date && (
              <span className="flex items-center gap-1.5"><CalendarDays className="size-4" /> {setlist.event_date}</span>
            )}
            {setlist.notes && <span>{setlist.notes}</span>}
          </div>
        </div>
        {isOwner && (
          <form action={remove}>
            <Button variant="destructive" size="sm" type="submit">{t("setlist.delete")}</Button>
          </form>
        )}
      </div>

      {!items?.length ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          {t("setlist.noSongs")}
        </div>
      ) : (
        <ol className="divide-y rounded-lg border">
          {items.map((it, i) => {
            const s = it.songs;
            if (!s) return null;
            const removeSong = removeSongFromSetlist.bind(null, id, it.song_id);
            return (
              <li key={it.song_id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-6 text-right font-mono text-sm text-muted-foreground">{i + 1}</span>
                <Link href={`/songs/${s.id}`} className="min-w-0 flex-1 hover:underline">
                  <div className="truncate font-medium">{s.title}</div>
                  {s.artist && <div className="truncate text-sm text-muted-foreground">{s.artist}</div>}
                </Link>
                {(it.key_override ?? s.key) && (
                  <Badge variant="secondary" className="font-mono">{it.key_override ?? s.key}</Badge>
                )}
                {isOwner && (
                  <form action={removeSong}>
                    <Button variant="ghost" size="icon-sm" type="submit" aria-label={t("setlist.remove")}>
                      <X className="size-4" />
                    </Button>
                  </form>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {isOwner && addable.length > 0 && (
        <>
          <Separator />
          <form action={add} className="flex flex-wrap items-center gap-2">
            <select
              name="song_id"
              className="h-8 min-w-60 flex-1 rounded-lg border border-input bg-background px-2 text-sm"
              defaultValue=""
            >
              <option value="" disabled>{t("setlist.addSong")}</option>
              {addable.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}{s.artist ? ` — ${s.artist}` : ""}
                </option>
              ))}
            </select>
            <Button type="submit" size="sm">{t("setlist.add")}</Button>
          </form>
        </>
      )}
    </div>
    </Container>
  );
}
