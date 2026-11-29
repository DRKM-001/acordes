import { createClient } from "@/lib/supabase/server";
import { ogCard, OG_SIZE } from "@/lib/og/card";
import type { Song } from "@/lib/types";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "acordes";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("songs")
    .select("title, artist, key, capo, tags, content")
    .eq("id", id)
    .maybeSingle<
      Pick<Song, "title" | "artist" | "key" | "capo" | "tags" | "content">
    >();
  if (!s)
    return ogCard({
      kicker: "acordes",
      title: "acordes",
      lines: [{ text: "Song chords & set lists", muted: true }],
    });
  const lines = [];
  if (s.artist) lines.push({ text: s.artist, muted: true });
  const meta = [
    s.key ? `Tono ${s.key}` : null,
    s.capo ? `Capo ${s.capo}` : null,
    ...(s.tags ?? []).slice(0, 3).map((x) => `#${x}`),
  ]
    .filter(Boolean)
    .join("  ·  ");
  if (meta) lines.push({ text: meta, muted: true });
  // First few lyric lines with chords, as a taste of the sheet.
  const mono = (s.content ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .slice(0, 3)
    .map((l) => (l.length > 60 ? l.slice(0, 58) + "…" : l));
  return ogCard({ kicker: "Canción", title: s.title, lines, mono });
}
