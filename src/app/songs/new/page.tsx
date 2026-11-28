import { SongForm } from "@/components/song-form";
import { createSong } from "@/app/songs/actions";

export const metadata = { title: "Add song" };

export default async function NewSongPage({ searchParams }: PageProps<"/songs/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Add a song</h1>
      <SongForm action={createSong} error={error} submitLabel="Add song" />
    </div>
  );
}
