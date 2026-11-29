import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import type { Song } from "@/lib/types";

export async function generateMetadata({
  params,
}: PageProps<"/songs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("title, artist, key, capo")
    .eq("id", id)
    .maybeSingle<Pick<Song, "title" | "artist" | "key" | "capo">>();
  if (!song) return { title: "Song" };
  const bits = [
    song.artist,
    song.key ? `Key ${song.key}` : null,
    song.capo ? `Capo ${song.capo}` : null,
  ].filter(Boolean);
  const description = bits.length ? bits.join(" · ") : "Chord sheet on acordes";
  return {
    title: song.title,
    description,
    alternates: { canonical: `/songs/${id}` },
    openGraph: {
      type: "music.song",
      title: song.title,
      description,
      url: `/songs/${id}`,
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: song.title,
      description,
      images: ["/og.png"],
    },
  };
}

export default async function SongPage({ params }: PageProps<"/songs/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: song },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).single<Song>(),
    supabase.auth.getUser(),
  ]);
  if (!song) notFound();
  const canEdit = !!user && user.id === song.created_by;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicComposition",
    name: song.title,
    ...(song.artist
      ? { composer: { "@type": "Person", name: song.artist } }
      : {}),
    ...(song.key ? { musicalKey: song.key } : {}),
    ...(song.tags?.length ? { keywords: song.tags.join(", ") } : {}),
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io"}/songs/${song.id}`,
    inLanguage: "es",
    isAccessibleForFree: true,
  };

  return (
    <Container>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="mx-auto max-w-2xl">
        <ChordSheet
          title={song.title}
          artist={song.artist}
          tags={song.tags}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          scripture={song.scripture}
          referenceUrl={song.reference_url}
          notes={song.notes}
          editHref={canEdit ? `/songs/${song.id}/edit` : null}
          sharePath={`/songs/${song.id}`}
        />
      </article>
    </Container>
  );
}
