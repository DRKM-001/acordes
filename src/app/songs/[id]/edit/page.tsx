import { notFound } from "next/navigation";
import { SongForm } from "@/components/song-form";
import { updateSong, deleteSong } from "@/app/songs/actions";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import type { Song } from "@/lib/types";

export const metadata = { title: "Edit song" };

export default async function EditSongPage({ params, searchParams }: PageProps<"/songs/[id]/edit">) {
  const { id } = await params;
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;

  const supabase = await createClient();
  const { data: song } = await supabase.from("songs").select("*").eq("id", id).single<Song>();
  if (!song) notFound();

  const update = updateSong.bind(null, id);
  const remove = deleteSong.bind(null, id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Edit song</h1>
        <form action={remove}>
          <Button variant="destructive" size="sm" type="submit">Delete</Button>
        </form>
      </div>
      <SongForm action={update} song={song} error={error} />
    </div>
  );
}
