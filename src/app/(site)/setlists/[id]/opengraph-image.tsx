import { createClient } from "@/lib/supabase/server";
import { ogCard, OG_SIZE } from "@/lib/og/card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "acordes";

type Row = {
  name: string;
  event_date: string | null;
  setlist_songs: {
    position: number;
    key_override: string | null;
    songs: { title: string; key: string | null } | null;
  }[];
};

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("setlists")
    .select(
      "name, event_date, setlist_songs(position, key_override, songs(title, key))",
    )
    .eq("id", id)
    .maybeSingle<Row>();
  if (!s) return ogCard({ kicker: "acordes", title: "acordes" });
  const songs = [...s.setlist_songs]
    .sort((a, b) => a.position - b.position)
    .filter((r) => r.songs);
  const lines = [
    {
      text: `${songs.length} canciones${s.event_date ? `  ·  ${s.event_date}` : ""}`,
      muted: true,
    },
  ];
  const mono = songs
    .slice(0, 4)
    .map(
      (r, i) =>
        `${i + 1}. ${r.songs!.title}${(r.key_override ?? r.songs!.key) ? `  —  ${r.key_override ?? r.songs!.key}` : ""}`,
    );
  if (songs.length > 4) mono.push(`… +${songs.length - 4}`);
  return ogCard({ kicker: "Lista", title: s.name, lines, mono });
}
