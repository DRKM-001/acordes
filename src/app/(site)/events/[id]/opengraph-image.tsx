import { createClient } from "@/lib/supabase/server";
import { ogCard, OG_SIZE } from "@/lib/og/card";
import { formatWhen } from "@/lib/events";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "acordes";

type Row = {
  name: string;
  starts_at: string | null;
  place: string | null;
  event_items: {
    position: number;
    songs: { title: string } | null;
    setlists: { name: string } | null;
  }[];
};

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("events")
    .select(
      "name, starts_at, place, event_items(position, songs(title), setlists(name))",
    )
    .eq("id", id)
    .maybeSingle<Row>();
  if (!e) return ogCard({ kicker: "acordes", title: "acordes" });
  const lines = [];
  const when = formatWhen(e.starts_at, "es");
  if (when || e.place)
    lines.push({
      text: [when, e.place].filter(Boolean).join("  ·  "),
      muted: true,
    });
  const items = [...e.event_items].sort((a, b) => a.position - b.position);
  const mono = items
    .slice(0, 4)
    .map(
      (it, i) =>
        `${i + 1}. ${it.setlists ? `♫ ${it.setlists.name}` : (it.songs?.title ?? "")}`,
    );
  if (items.length > 4) mono.push(`… +${items.length - 4}`);
  return ogCard({ kicker: "Evento", title: e.name, lines, mono });
}
