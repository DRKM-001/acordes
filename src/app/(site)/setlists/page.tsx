import Link from "next/link";
import { getTz } from "@/lib/tz-server";
import { Plus, CalendarDays, ListMusic, Clock3 } from "lucide-react";
import { OrgChip } from "@/components/org-chip";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { createClient } from "@/lib/supabase/server";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { getMyOrgs, getCurrentOrg, isAdmin } from "@/lib/org/server";
import { formatWhen } from "@/lib/events";
import { isoHoursAgo, timeAgo } from "@/lib/time";
import {
  setSetlistPublic,
  moveSetlistTo,
  deleteSetlistHere,
} from "@/app/(app)/setlists/actions";
import { SetlistCardMenu } from "@/components/setlist-card-menu";

export const metadata = { title: "Set lists" };

type Row = Pick<
  Setlist,
  | "id"
  | "name"
  | "event_date"
  | "notes"
  | "is_public"
  | "updated_at"
  | "org_id"
  | "created_by"
> & {
  setlist_songs: {
    position: number;
    key_override: string | null;
    songs: { title: string; key: string | null } | null;
  }[];
};

export default async function SetlistsPage({
  searchParams,
}: PageProps<"/setlists">) {
  const sp = await searchParams;
  const join = typeof sp.join === "string" ? sp.join : null;
  const mine = sp.scope === "all";
  const { t, locale } = await getT();
  const tz = await getTz();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const orgs = user ? await getMyOrgs() : [];
  const org = user ? await getCurrentOrg(orgs) : null;
  const cols =
    "id, name, event_date, notes, is_public, updated_at, org_id, created_by, setlist_songs(position, key_override, songs(title, key))";
  // Default: the current group's lists. "Todas": every list in every group I belong to.
  const { data: setlists } =
    user && mine
      ? await supabase
          .from("setlists")
          .select(cols)
          .in(
            "org_id",
            orgs.map((o) => o.id),
          )
          .order("updated_at", { ascending: false })
          .returns<Row[]>()
      : org
        ? await supabase
            .from("setlists")
            .select(cols)
            .eq("org_id", org.id)
            .order("event_date", { ascending: false, nullsFirst: false })
            .returns<Row[]>()
        : { data: [] as Row[] };
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));

  // Next upcoming event each set list is part of (one query for the whole page).
  const ids = (setlists ?? []).map((s) => s.id);
  const { data: uses } = ids.length
    ? await supabase
        .from("event_items")
        .select("setlist_id, events!inner(id, name, starts_at)")
        .in("setlist_id", ids)
        .gte("events.starts_at", isoHoursAgo(6))
        .returns<
          {
            setlist_id: string;
            events: { id: string; name: string; starts_at: string | null };
          }[]
        >()
    : { data: [] };
  const nextEvent = new Map<
    string,
    { name: string; starts_at: string | null }
  >();
  for (const u of uses ?? []) {
    const cur = nextEvent.get(u.setlist_id);
    if (!cur || (u.events.starts_at ?? "") < (cur.starts_at ?? ""))
      nextEvent.set(u.setlist_id, u.events);
  }
  const ago = (iso: string) => timeAgo(iso, locale);

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {t("setlists.title")}
            </h1>
            {org ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <OrgChip org={org} />
                <div className="inline-flex rounded-full border p-0.5 font-mono text-[11px]">
                  <Link
                    href="/setlists"
                    className={
                      !mine
                        ? "rounded-full bg-foreground px-2.5 py-0.5 text-background"
                        : "rounded-full px-2.5 py-0.5 text-muted-foreground hover:text-foreground"
                    }
                  >
                    {org.name}
                  </Link>
                  <Link
                    href="/setlists?scope=all"
                    className={
                      mine
                        ? "rounded-full bg-foreground px-2.5 py-0.5 text-background"
                        : "rounded-full px-2.5 py-0.5 text-muted-foreground hover:text-foreground"
                    }
                  >
                    {t("setlists.scopeMine")}
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("setlists.subtitle")}
              </p>
            )}
          </div>
          {user && (
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/setlists/new" />}
            >
              <Plus className="size-4" /> {t("setlists.new")}
            </Button>
          )}
        </div>

        {join === "invalid" && (
          <p className="font-mono text-xs text-destructive">
            {t("join.invalid")}
          </p>
        )}
        {join === "ok" && org && (
          <p className="font-mono text-xs text-muted-foreground">
            {t("join.joined")} · {org.name}
          </p>
        )}

        {!user ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("setlists.signInHint")}{" "}
            <Link
              href="/login?next=/setlists"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {t("nav.signIn")}
            </Link>
          </div>
        ) : !setlists?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {mine ? t("setlists.noneMine") : t("setlists.none")}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {setlists.map((s) => {
              const songs = [...(s.setlist_songs ?? [])]
                .filter((x) => x.songs)
                .sort((a, b) => a.position - b.position);
              const count = songs.length;
              const shown = songs.slice(0, 6);
              return (
                <li key={s.id} className="relative">
                  <div className="absolute top-3 right-3 z-10">
                    <SetlistCardMenu
                      id={s.id}
                      name={s.name}
                      canPlay={count > 0}
                      moveTargets={orgs
                        .filter((o) => o.id !== s.org_id)
                        .map((o) => ({ id: o.id, name: o.name }))}
                      canDelete={
                        s.created_by === user?.id ||
                        isAdmin(orgs.find((o) => o.id === s.org_id)?.role)
                      }
                      move={moveSetlistTo.bind(null, s.id)}
                      remove={deleteSetlistHere.bind(null, s.id)}
                    />
                  </div>
                  <Link
                    href={`/setlists/${s.id}`}
                    className="flex h-full flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-semibold tracking-tight">
                          {s.name}
                        </div>
                        {mine && s.org_id && orgName.get(s.org_id) && (
                          <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            {orgName.get(s.org_id)}
                          </div>
                        )}
                        {s.notes && (
                          <div className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                            {s.notes}
                          </div>
                        )}
                      </div>
                      <ShareButton
                        path={`/setlists/${s.id}`}
                        title={s.name}
                        size="icon-xs"
                        className="-mt-1 mr-8 shrink-0"
                        enable={
                          !s.is_public
                            ? setSetlistPublic.bind(null, s.id, true)
                            : undefined
                        }
                      />
                    </div>
                    {shown.length > 0 && (
                      <ol className="space-y-0.5 font-mono text-[11.5px] leading-5">
                        {shown.map((x, i) => (
                          <li key={i} className="flex items-baseline gap-2">
                            <span className="w-4 shrink-0 text-right text-muted-foreground/50 tabular-nums">
                              {i + 1}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-foreground/80">
                              {x.songs!.title}
                            </span>
                            <span className="shrink-0 font-bold text-chord">
                              {x.key_override ?? x.songs!.key ?? ""}
                            </span>
                          </li>
                        ))}
                        {count > shown.length && (
                          <li className="pl-6 text-muted-foreground/60">
                            +{count - shown.length}
                          </li>
                        )}
                      </ol>
                    )}
                    <div className="mt-auto flex min-w-0 items-center gap-3 font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <ListMusic className="size-3.5" /> {count}{" "}
                        {count === 1
                          ? t("col.song")
                          : t("col.songs").toLowerCase()}
                      </span>
                      {nextEvent.has(s.id) ? (
                        <span className="inline-flex min-w-0 items-center gap-1 text-foreground/80">
                          <CalendarDays className="size-3.5 shrink-0 text-chord" />
                          <span className="truncate">
                            {nextEvent.get(s.id)!.name}
                            {nextEvent.get(s.id)!.starts_at && (
                              <span className="text-muted-foreground">
                                {" "}
                                ·{" "}
                                {formatWhen(
                                  nextEvent.get(s.id)!.starts_at,
                                  locale,
                                  tz,
                                )}
                              </span>
                            )}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3.5" /> {t("setlists.edited")}{" "}
                          {ago(s.updated_at)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Container>
  );
}
