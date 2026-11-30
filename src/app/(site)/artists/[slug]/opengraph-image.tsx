import { ogCard, OG_SIZE } from "@/lib/og/card";
import { getArtist } from "@/lib/artists";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "acordes";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const a = await getArtist(slug);
  if (!a) return ogCard({ kicker: "acordes", title: "acordes" });
  const n = a.songs.length;
  return ogCard({
    kicker: "Artista",
    title: a.name,
    lines: [
      { text: `${n} ${n === 1 ? "canción" : "canciones"}`, muted: true },
      ...a.songs.slice(0, 3).map((s) => ({
        text: `${s.title}${s.key ? `  ·  ${s.key}` : ""}`,
      })),
    ],
  });
}
