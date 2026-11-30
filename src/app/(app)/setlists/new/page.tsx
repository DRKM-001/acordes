import { Container } from "@/components/container";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createSetlist } from "@/app/(app)/setlists/actions";
import { getT } from "@/lib/i18n/server";

export const metadata = { title: "New set list" };

export default async function NewSetlistPage({
  searchParams,
}: PageProps<"/setlists/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const { t } = await getT();
  return (
    <Container>
      <div className="mx-auto max-w-xl space-y-6">
        <BackLink
          href="/setlists"
          label={t("nav.setlists")}
          className="-mb-4"
        />
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("newSetlist.title")}
        </h1>
        <form action={createSetlist} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{t("newSetlist.name")}</Label>
            <Input
              id="name"
              name="name"
              required
              placeholder={t("newSetlist.namePlaceholder")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event_date">{t("newSetlist.date")}</Label>
            <Input id="event_date" name="event_date" type="date" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">{t("newSetlist.notes")}</Label>
            <Textarea id="notes" name="notes" rows={3} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit">{t("newSetlist.create")}</Button>
        </form>
      </div>
    </Container>
  );
}
