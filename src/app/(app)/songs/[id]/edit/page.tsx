import { notFound } from "next/navigation";
import { SongForm } from "@/components/song-form";
import { updateSong, deleteSong } from "@/app/(app)/songs/actions";
import { createClient } from "@/lib/supabase/server";
import { ConfirmSubmit } from "@/components/confirm-submit";
import type { Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "Edit song" };

export default async function EditSongPage({ params }: PageProps<"/songs/[id]/edit">) {
  const { id } = await params;
  const { t } = await getT();

  const supabase = await createClient();
  const { data: song } = await supabase.from("songs").select("*").eq("id", id).single<Song>();
  if (!song) notFound();

  const update = updateSong.bind(null, id);
  const remove = deleteSong.bind(null, id);

  return (
    <SongForm
      action={update}
      song={song}
      heading={t("editor.editTitle")}
      submitLabel={t("editor.save")}
      aside={
        <form action={remove}>
          <ConfirmSubmit
            variant="ghost"
            size="sm"
            className="w-full text-muted-foreground hover:text-destructive"
            message={t("editor.deleteConfirm", { title: song.title })}
          >
            {t("editor.delete")}
          </ConfirmSubmit>
        </form>
      }
    />
  );
}
