import { SongForm } from "@/components/song-form";
import { createSong } from "@/app/(app)/songs/actions";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Add song" };

export default async function NewSongPage() {
  const { t } = await getT();
  return <SongForm action={createSong} heading={t("editor.addTitle")} submitLabel={t("editor.add")} />;
}
