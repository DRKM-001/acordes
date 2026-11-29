import Link from "next/link";
import { Plus, CalendarDays, MapPin, Building2, ListMusic } from "lucide-react";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { createClient } from "@/lib/supabase/server";
import { getMyOrgs, getCurrentOrg } from "@/lib/org/server";
import { setEventPublic } from "@/app/(app)/events/actions";
import { formatWhen } from "@/lib/events";
import { getT } from "@/lib/i18n/server";
import type { Event } from "@/lib/types";

export const metadata = { title: "Events" };

type Row = Event & { event_items: { id: string }[] };

export default async function EventsPage() {
  const { t, locale } = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const orgs = user ? await getMyOrgs() : [];
  const org = user ? await getCurrentOrg(orgs) : null;
  const { data: events } = org
    ? await supabase
        .from("events")
        .select("*, event_items(id)")
        .eq("org_id", org.id)
        .order("starts_at", { ascending: true, nullsFirst: false })
        .returns<Row[]>()
    : { data: [] as Row[] };

  // eslint-disable-next-line react-hooks/purity -- request-time cutoff; an event stays "upcoming" for 6h after it starts
  const now = Date.now() - 6 * 3600_000;
  const upcoming = (events ?? []).filter(
    (e) => !e.starts_at || new Date(e.starts_at).getTime() >= now,
  );
  const past = (events ?? [])
    .filter((e) => e.starts_at && new Date(e.starts_at).getTime() < now)
    .reverse();

  const Card = ({ e }: { e: Row }) => (
    <li>
      <Link
        href={`/events/${e.id}`}
        className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
      >
        <div className="flex min-w-0 items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-semibold tracking-tight">
              {e.name}
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-3 font-mono text-[11px] text-muted-foreground">
              {e.starts_at && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarDays className="size-3" />{" "}
                  {formatWhen(e.starts_at, locale)}
                </span>
              )}
              {e.place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" /> {e.place}
                </span>
              )}
            </div>
          </div>
          <ShareButton
            path={`/events/${e.id}`}
            title={e.name}
            size="icon-xs"
            className="-mt-1 -mr-1 shrink-0"
            enable={
              !e.is_public ? setEventPublic.bind(null, e.id, true) : undefined
            }
          />
        </div>
        {e.notes && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {e.notes}
          </p>
        )}
        <div className="mt-auto inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
          <ListMusic className="size-3.5" /> {e.event_items.length}{" "}
          {t("events.items")}
        </div>
      </Link>
    </li>
  );

  return (
    <Container className="max-w-4xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {t("events.title")}
            </h1>
            {org ? (
              <Link
                href={`/org/${org.slug}`}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                <Building2 className="size-3.5" /> {org.name}
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("events.subtitle")}
              </p>
            )}
          </div>
          {user && (
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/events/new" />}
            >
              <Plus className="size-4" /> {t("events.new")}
            </Button>
          )}
        </div>

        {!user ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("events.signInHint")}{" "}
            <Link
              href="/login?next=/events"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {t("nav.signIn")}
            </Link>
          </div>
        ) : !events?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("events.none")}
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t("events.upcoming")}
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((e) => (
                    <Card key={e.id} e={e} />
                  ))}
                </ul>
              </section>
            )}
            {past.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t("events.past")}
                </h2>
                <ul className="grid gap-3 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
                  {past.map((e) => (
                    <Card key={e.id} e={e} />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </Container>
  );
}
