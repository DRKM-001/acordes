import { SongForm } from "@/components/song-form";
import { createSong } from "@/app/(app)/songs/actions";
import { getT } from "@/lib/i18n/server";
import { getMyOrgs, getCurrentOrg } from "@/lib/org/server";

export const metadata = { title: "Add song" };

export default async function NewSongPage() {
  const { t } = await getT();
  const all = await getMyOrgs();
  const current = await getCurrentOrg(all);
  const orgs = all
    .filter((o) => !o.is_personal)
    .map((o) => ({ id: o.id, name: o.name }));
  return (
    <SongForm
      action={createSong}
      heading={t("editor.addTitle")}
      back={{ href: "/", label: t("nav.songs") }}
      submitLabel={t("editor.add")}
      orgs={orgs}
      defaultOrgId={current && !current.is_personal ? current.id : null}
    />
  );
}
