import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { PlayBar } from "@/components/play-bar";
import { semitonesBetween } from "@/lib/chords";
import type { Setlist, SetlistSong, Song } from "@/lib/types";

type Item = SetlistSong & { songs: Song };

export default async function PlayPage({ params, searchParams }: PageProps<"/setlists/[id]/play">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();

  const [{ data: setlist }, { data: items }] = await Promise.all([
    supabase.from("setlists").select("id, name").eq("id", id).single<Pick<Setlist, "id" | "name">>(),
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

  const n = Math.min(Math.max(parseInt(String(sp.i ?? "1"), 10) || 1, 1), songs.length);
  const item = songs[n - 1];
  const song = item.songs;

  return (
    <>
      <PlayBar
        setlistId={id}
        setlistName={setlist.name}
        index={n}
        songs={songs.map((s) => ({ id: s.song_id, title: s.songs.title, key: s.key_override ?? s.songs.key }))}
      />
      <div className="mx-auto w-full max-w-2xl px-4 py-8">
        <ChordSheet
          key={song.id}
          title={song.title}
          artist={song.artist}
          tags={song.tags}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          initialSemitones={semitonesBetween(song.key, item.key_override)}
        />
      </div>
    </>
  );
}
