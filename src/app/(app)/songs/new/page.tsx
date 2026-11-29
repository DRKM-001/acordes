import { SongForm } from "@/components/song-form";
import { createSong } from "@/app/(app)/songs/actions";

export const metadata = { title: "Add song" };

export default async function NewSongPage({ searchParams }: PageProps<"/songs/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  return <SongForm action={createSong} error={error} heading="Add a song" submitLabel="Add song" />;
}
