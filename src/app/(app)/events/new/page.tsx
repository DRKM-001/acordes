import { Container } from "@/components/container";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { createEvent } from "@/app/(app)/events/actions";
import { getT } from "@/lib/i18n/server";
import { getCurrentOrg } from "@/lib/org/server";
import { EventFields } from "@/components/event-fields";
import { OrgChip } from "@/components/org-chip";

export const metadata = { title: "New event" };

export default async function NewEventPage({
  searchParams,
}: PageProps<"/events/new">) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : null;
  const { t } = await getT();
  const org = await getCurrentOrg();
  return (
    <Container>
      <div className="mx-auto max-w-xl space-y-6">
        <BackLink href="/events" label={t("nav.events")} className="-mb-4" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("eventNew.title")}
          </h1>
          {org && !org.is_personal && <OrgChip org={org} />}
        </div>
        <form action={createEvent} className="space-y-4">
          <EventFields />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-10 w-full sm:h-9 sm:w-auto">
            {t("eventNew.create")}
          </Button>
        </form>
      </div>
    </Container>
  );
}
