import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { getSongPrefs } from "@/lib/prefs/server";

import { PerformBar } from "@/components/perform-bar";
import { semitonesBetween } from "@/lib/chords";
import type { Song } from "@/lib/types";

export async function generateMetadata({
  params,
}: PageProps<"/songs/[id]/play">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("songs")
    .select("title")
    .eq("id", id)
    .maybeSingle<{ title: string }>();
  return { title: data?.title ?? "Play", robots: { index: false } };
}

/** Single-song performance mode: full screen, big type, autoscroll, wake lock. */
export default async function SongPlayPage({
  params,
  searchParams,
}: PageProps<"/songs/[id]/play">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("*")
    .eq("id", id)
    .maybeSingle<Song>();
  if (!song) notFound();
  const myPref = (await getSongPrefs([song.id])).get(song.id);
  const key = typeof sp.key === "string" ? sp.key : (myPref?.key ?? null);
  return (
    <>
      <main
        className="mx-auto w-full max-w-2xl flex-1 px-4 pb-[calc(60vh)]"
        style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top))" }}
      >
        <ChordSheet
          perform
          title={song.title}
          artist={song.artist}
          tags={null}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          scripture={song.scripture}
          tempo={song.tempo}
          timeSig={song.time_sig}
          referenceUrl={song.reference_url}
          notes={song.notes}
          initialSemitones={key ? semitonesBetween(song.key, key) : 0}
          initialCapo={myPref?.capo ?? null}
        />
      </main>
      <PerformBar exitHref={`/songs/${id}`} title={song.title} />
    </>
  );
}
