import { notFound } from "next/navigation";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import type { Song } from "@/lib/types";

export default async function SongPage({ params }: PageProps<"/songs/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: song }, { data: { user } }] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).single<Song>(),
    supabase.auth.getUser(),
  ]);
  if (!song) notFound();
  const canEdit = !!user && user.id === song.created_by;

  return (
    <Container>
      <article className="mx-auto max-w-2xl">
        <ChordSheet
          title={song.title}
          artist={song.artist}
          tags={song.tags}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          editHref={canEdit ? `/songs/${song.id}/edit` : null}
        />
      </article>
    </Container>
  );
}
