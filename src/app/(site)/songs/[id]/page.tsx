import { Container } from "@/components/container";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Song } from "@/lib/types";

export default async function SongPage({ params }: PageProps<"/songs/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: song }, { data: { user } }] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).single<Song>(),
    supabase.auth.getUser(),
  ]);
  if (!song) notFound();
  const canEdit = user && user.id === song.created_by;

  return (
    <Container>
    <article className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{song.title}</h1>
          {song.artist && <p className="text-sm text-muted-foreground">{song.artist}</p>}
          {!!song.tags?.length && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {song.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
            </div>
          )}
        </div>
        {canEdit && (
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/songs/${song.id}/edit`} />}>
            <Pencil className="size-4" /> Edit
          </Button>
        )}
      </div>
      <ChordSheet content={song.content} songKey={song.key} capo={song.capo} />
    </article>
    </Container>
  );
}
