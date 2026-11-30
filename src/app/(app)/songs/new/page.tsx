import { SongForm } from "@/components/song-form";
import { createSong } from "@/app/(app)/songs/actions";
import { getT } from "@/lib/i18n/server";
import { getMyOrgs, getCurrentOrg } from "@/lib/org/server";

export const metadata = { title: "Add song" };

export default async function NewSongPage({
  searchParams,
}: PageProps<"/songs/new">) {
  const sp = await searchParams;
  const { t } = await getT();
  const all = await getMyOrgs();
  const current = await getCurrentOrg(all);
  const orgs = all
    .filter((o) => !o.is_personal)
    .map((o) => ({ id: o.id, name: o.name, kind: o.kind }));
  // ?org=<id> (from an artist profile's "Nueva canción") preselects that profile.
  const fromQuery =
    typeof sp.org === "string" && orgs.some((o) => o.id === sp.org)
      ? sp.org
      : null;
  return (
    <SongForm
      action={createSong}
      heading={t("editor.addTitle")}
      back={{ href: "/", label: t("nav.songs") }}
      submitLabel={t("editor.add")}
      orgs={orgs}
      defaultOrgId={
        fromQuery ?? (current && !current.is_personal ? current.id : null)
      }
    />
  );
}
