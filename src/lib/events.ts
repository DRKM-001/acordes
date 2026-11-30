import { DEFAULT_TZ, partsInTz } from "@/lib/tz";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Song } from "@/lib/types";

export type ProgramEntry = {
  song: Song;
  /** Key to play it in (set list override, event override, or the song's own). */
  key: string | null;
  /** Which set list it came from, if any. */
  setlist: { id: string; name: string } | null;
};

type RawItem = {
  id: string;
  position: number;
  key_override: string | null;
  songs: Song | null;
  setlists: {
    id: string;
    name: string;
    setlist_songs: {
      position: number;
      key_override: string | null;
      songs: Song | null;
    }[];
  } | null;
};

/** The event's program flattened to songs, in play order. */
export async function loadProgram(
  supabase: SupabaseClient,
  eventId: string,
): Promise<ProgramEntry[]> {
  const { data } = await supabase
    .from("event_items")
    .select(
      "id, position, key_override, songs(*), setlists(id, name, setlist_songs(position, key_override, songs(*)))",
    )
    .eq("event_id", eventId)
    .order("position")
    .returns<RawItem[]>();
  const out: ProgramEntry[] = [];
  for (const it of data ?? []) {
    if (it.songs) {
      out.push({
        song: it.songs,
        key: it.key_override ?? it.songs.key,
        setlist: null,
      });
    } else if (it.setlists) {
      const rows = [...it.setlists.setlist_songs]
        .filter((r) => r.songs)
        .sort((a, b) => a.position - b.position);
      for (const r of rows) {
        out.push({
          song: r.songs!,
          key: r.key_override ?? r.songs!.key,
          setlist: { id: it.setlists.id, name: it.setlists.name },
        });
      }
    }
  }
  return out;
}

export function formatWhen(
  iso: string | null,
  locale: string,
  tz: string = DEFAULT_TZ,
) {
  if (!iso) return null;
  const hasTime = partsInTz(iso, tz).time !== "00:00";
  return new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(hasTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: tz,
  }).format(new Date(iso));
}
