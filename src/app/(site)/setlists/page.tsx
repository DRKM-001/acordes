import Link from "next/link";
import { Plus, CalendarDays, ListMusic } from "lucide-react";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { ShareButton } from "@/components/share-button";
import { createClient } from "@/lib/supabase/server";
import type { Setlist } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { getMyOrgs, getCurrentOrg } from "@/lib/org/server";
import { setSetlistPublic } from "@/app/(app)/setlists/actions";
import { Building2 } from "lucide-react";

export const metadata = { title: "Set lists" };

type Row = Pick<
  Setlist,
  "id" | "name" | "event_date" | "notes" | "is_public"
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
  const { t } = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const orgs = user ? await getMyOrgs() : [];
  const org = user ? await getCurrentOrg(orgs) : null;
  const { data: setlists } = org
    ? await supabase
        .from("setlists")
        .select(
          "id, name, event_date, notes, setlist_songs(position, key_override, songs(title, key))",
        )
        .eq("org_id", org.id)
        .order("event_date", { ascending: false, nullsFirst: false })
        .returns<Row[]>()
    : { data: [] as Row[] };

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {t("setlists.title")}
            </h1>
            {org ? (
              <Link
                href={`/org/${org.slug}`}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
              >
                <Building2 className="size-3.5" /> {org.name}
                {orgs.length > 1 && (
                  <span className="opacity-60">· {t("org.switchHint")}</span>
                )}
              </Link>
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
            {t("setlists.none")}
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
                <li key={s.id}>
                  <Link
                    href={`/setlists/${s.id}`}
                    className="flex h-full flex-col gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-semibold tracking-tight">
                          {s.name}
                        </div>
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
                        className="-mt-1 -mr-1 shrink-0"
                        enable={!s.is_public ? setSetlistPublic.bind(null, s.id, true) : undefined}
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
                    <div className="mt-auto flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <ListMusic className="size-3.5" /> {count}{" "}
                        {count === 1
                          ? t("col.song")
                          : t("col.songs").toLowerCase()}
                      </span>
                      {s.event_date && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <CalendarDays className="size-3.5" /> {s.event_date}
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
