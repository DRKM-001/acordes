import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { getSongPrefs } from "@/lib/prefs/server";

import { PlayBar } from "@/components/play-bar";
import { semitonesBetween } from "@/lib/chords";
import { loadProgram } from "@/lib/events";
import type { Event } from "@/lib/types";

export default async function EventPlayPage({
  params,
  searchParams,
}: PageProps<"/events/[id]/play">) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: event }, program] = await Promise.all([
    supabase
      .from("events")
      .select("id, name")
      .eq("id", id)
      .maybeSingle<Pick<Event, "id" | "name">>(),
    loadProgram(supabase, id),
  ]);
  if (!event) notFound();
  if (!program.length) redirect(`/events/${id}`);

  const n = Math.min(
    Math.max(parseInt(String(sp.i ?? "1"), 10) || 1, 1),
    program.length,
  );
  const entry = program[n - 1];
  const song = entry.song;
  const myPref = (await getSongPrefs([song.id])).get(song.id);

  return (
    <>
      <main
        className="mx-auto w-full max-w-2xl flex-1 px-4 lg:max-w-6xl lg:px-10 pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
        style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top))" }}
      >
        <ChordSheet
          perform
          columns
          key={`${song.id}-${n}`}
          title={song.title}
          artist={song.artist}
          tags={null}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          scripture={song.scripture}
          referenceUrl={song.reference_url}
          notes={song.notes}
          initialSemitones={semitonesBetween(song.key, entry.key)}
          initialCapo={myPref?.capo ?? null}
        />
      </main>
      <PlayBar
        basePath={`/events/${id}`}
        name={event.name}
        index={n}
        songs={program.map((p, i) => ({
          id: `${p.song.id}-${i}`,
          title: p.setlist
            ? `${p.song.title} · ${p.setlist.name}`
            : p.song.title,
          key: p.key,
        }))}
      />
    </>
  );
}
