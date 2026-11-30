import { Users, MicVocal } from "lucide-react";
import { Container } from "@/components/container";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { createOrg } from "@/lib/org/actions";
import { getT } from "@/lib/i18n/server";
import { OrgNameFields } from "@/components/org-name-fields";

export const metadata = { title: "New organization" };

export default async function NewOrgPage({
  searchParams,
}: PageProps<"/org/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const kind = sp.kind === "artist" ? "artist" : "group";
  const { t } = await getT();
  return (
    <Container>
      <div className="mx-auto max-w-xl space-y-6">
        <BackLink href="/" label={t("nav.songs")} className="-mb-4" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("orgNew.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("orgNew.subtitle")}
          </p>
        </div>
        <form action={createOrg} className="space-y-4">
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">{t("orgNew.kind")}</legend>
            {(
              [
                [
                  "group",
                  Users,
                  t("orgNew.kindGroup"),
                  t("orgNew.kindGroupHint"),
                ],
                [
                  "artist",
                  MicVocal,
                  t("orgNew.kindArtist"),
                  t("orgNew.kindArtistHint"),
                ],
              ] as const
            ).map(([value, Icon, label, hint]) => (
              <label
                key={value}
                className="flex cursor-pointer flex-col gap-1 rounded-lg border p-3 has-checked:border-foreground has-checked:bg-muted/40"
              >
                <input
                  type="radio"
                  name="kind"
                  value={value}
                  defaultChecked={kind === value}
                  className="sr-only"
                />
                <span className="flex items-center gap-2 font-semibold">
                  <Icon className="size-4" /> {label}
                </span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </label>
            ))}
          </fieldset>
          <OrgNameFields
            labels={{
              name: t("orgNew.name"),
              slug: t("orgNew.slug"),
              hint: t("orgNew.slugHint"),
            }}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label className="sr-only">{t("orgNew.create")}</Label>
            <Button type="submit">{t("orgNew.create")}</Button>
          </div>
        </form>
      </div>
    </Container>
  );
}
