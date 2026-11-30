import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { getSongPrefs } from "@/lib/prefs/server";

import { PlayBar } from "@/components/play-bar";
import { semitonesBetween } from "@/lib/chords";
import type { Setlist, SetlistSong, Song } from "@/lib/types";

type Item = SetlistSong & { songs: Song };

export default async function PlayPage({
  params,
  searchParams,
}: PageProps<"/setlists/[id]/play">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();

  const [{ data: setlist }, { data: items }] = await Promise.all([
    supabase
      .from("setlists")
      .select("id, name")
      .eq("id", id)
      .single<Pick<Setlist, "id" | "name">>(),
    supabase
      .from("setlist_songs")
      .select("setlist_id, song_id, position, key_override, songs(*)")
      .eq("setlist_id", id)
      .order("position")
      .returns<Item[]>(),
  ]);
  if (!setlist) notFound();
  const songs = (items ?? []).filter((i) => i.songs);
  if (!songs.length) redirect(`/setlists/${id}`);

  const n = Math.min(
    Math.max(parseInt(String(sp.i ?? "1"), 10) || 1, 1),
    songs.length,
  );
  const item = songs[n - 1];
  const song = item.songs;
  const myPref = (await getSongPrefs([song.id])).get(song.id);

  return (
    <>
      {/* content; bottom padding leaves room for the bar + home indicator */}
      <main
        className="mx-auto w-full max-w-2xl flex-1 px-4 lg:max-w-6xl lg:px-10 pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
        style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top))" }}
      >
        <ChordSheet
          perform
          columns
          key={song.id}
          title={song.title}
          artist={song.artist}
          tags={null}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          scripture={song.scripture}
          referenceUrl={song.reference_url}
          notes={song.notes}
          initialSemitones={semitonesBetween(song.key, item.key_override)}
          initialCapo={myPref?.capo ?? null}
        />
      </main>
      <PlayBar
        basePath={`/setlists/${id}`}
        name={setlist.name}
        index={n}
        songs={songs.map((s) => ({
          id: s.song_id,
          title: s.songs.title,
          key: s.key_override ?? s.songs.key,
        }))}
      />
    </>
  );
}
