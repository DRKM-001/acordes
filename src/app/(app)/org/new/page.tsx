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
