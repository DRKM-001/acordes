import Link from "next/link";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Song } from "@/lib/types";
import { getT } from "@/lib/i18n/server";
import { SongFilter, type Facet } from "@/components/song-filter";
import { SearchBox } from "@/components/search-box";
import { Suspense } from "react";
import { SaveToggle } from "@/components/save-toggle";
import { getSavedIds, inLibrary } from "@/lib/library/server";
import { getMyOrgs } from "@/lib/org/server";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const letter =
    typeof sp.l === "string" && /^[A-Z]$/i.test(sp.l) ? sp.l.toUpperCase() : "";

  const key = typeof sp.k === "string" ? sp.k : "";
  const tags = (Array.isArray(sp.tag) ? sp.tag : sp.tag ? [sp.tag] : []).map(
    (x) => x.toLowerCase(),
  );
  const artist = typeof sp.a === "string" ? sp.a : "";
  const capo = sp.capo === "1";
  const mine = sp.mine === "1";
  // Signed in: your Repertorio (library) only; community songs show up only as
  // search results below it. Guests: every public song.

  const { t } = await getT();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: all } = await supabase
    .from("songs")
    .select("id, title, artist, key, capo, tags, created_by, org_id")
    .order("title", { ascending: true })
    .limit(1000)
    .returns<
      Pick<
        Song,
        | "id"
        | "title"
        | "artist"
        | "key"
        | "capo"
        | "tags"
        | "created_by"
        | "org_id"
      >[]
    >();

  const saved = await getSavedIds(supabase, user?.id);
  const myOrgIds = user
    ? new Set((await getMyOrgs()).map((o) => o.id))
    : new Set<string>();
  const libraryMode = !!user;
  const isMine = (s: {
    id: string;
    created_by: string | null;
    org_id?: string | null;
  }) => inLibrary(s, user?.id, saved, myOrgIds);
  const rows = (all ?? []).filter((s) => !libraryMode || isMine(s));
  // Community hits for a search: public songs not already in my repertorio.
  const norm = (x: string) => x.toLowerCase();
  // Case- and accent-insensitive ("renuevame" finds "Renuévame").
  const fold = (x: string) =>
    x
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  // Text search + letter first (facet counts reflect these), then the facet filters.
  const base = rows.filter((s) => {
    if (letter && !s.title.toUpperCase().startsWith(letter)) return false;
    if (q) {
      const n = fold(q);
      const hit =
        fold(s.title).includes(n) ||
        (s.artist && fold(s.artist).includes(n)) ||
        (s.tags ?? []).some((x) => fold(x).includes(n));
      if (!hit) return false;
    }
    return true;
  });
  const songs = base.filter((s) => {
    if (key && s.key !== key) return false;
    if (tags.length && !tags.every((x) => (s.tags ?? []).map(norm).includes(x)))
      return false;
    if (artist && (s.artist ?? "") !== artist) return false;
    if (capo && !s.capo) return false;
    if (mine && s.created_by !== user?.id) return false;
    return true;
  });

  const community =
    libraryMode && fold(q).length >= 2
      ? (all ?? [])
          .filter((s) => !isMine(s))
          .filter((s) => {
            const n = fold(q);
            return (
              fold(s.title).includes(n) ||
              (s.artist && fold(s.artist).includes(n)) ||
              (s.tags ?? []).some((x) => fold(x).includes(n))
            );
          })
          .slice(0, 50)
      : [];

  const facet = (pick: (s: (typeof rows)[number]) => string[]): Facet[] => {
    const m = new Map<string, number>();
    for (const s of base)
      for (const v of pick(s)) if (v) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m].map(([value, count]) => ({ value, count }));
  };
  const KEY_ORDER = [
    "C",
    "C#",
    "Db",
    "D",
    "D#",
    "Eb",
    "E",
    "F",
    "F#",
    "Gb",
    "G",
    "G#",
    "Ab",
    "A",
    "A#",
    "Bb",
    "B",
  ];
  const keyRank = (k: string) => {
    const i = KEY_ORDER.indexOf(k.replace(/m$/, ""));
    return (i < 0 ? 99 : i) * 2 + (k.endsWith("m") ? 1 : 0);
  };
  const keys = facet((s) => [s.key ?? ""]).sort(
    (a, b) => keyRank(a.value) - keyRank(b.value),
  );
  const tagFacets = facet((s) => (s.tags ?? []).map(norm)).sort(
    (a, b) => b.count - a.count || a.value.localeCompare(b.value),
  );
  const artists = facet((s) => [s.artist ?? ""]).sort((a, b) =>
    a.value.localeCompare(b.value),
  );
  const filtered = !!(key || tags.length || artist || capo || mine);

  const keep = new URLSearchParams();
  if (q) keep.set("q", q);
  if (key) keep.set("k", key);
  tags.forEach((x) => keep.append("tag", x));
  if (artist) keep.set("a", artist);
  if (capo) keep.set("capo", "1");
  if (mine) keep.set("mine", "1");
  const href = (l: string) => {
    const p = new URLSearchParams(keep);
    if (l) p.set("l", l);
    const qs = p.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("home.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {user ? t("library.hint") : t("home.subtitle")}
          </p>
        </div>

        <Suspense>
          <SongFilter
            keys={keys}
            tags={tagFacets}
            artists={artists}
            state={{ key, tags, artist, capo, mine }}
            signedIn={!!user}
            total={base.length}
            shown={songs.length}
          >
            <SearchBox initial={q} placeholder={t("home.search")} />
          </SongFilter>
        </Suspense>

        {/* A–Z chooser */}
        <nav
          aria-label={t("home.filterByLetter")}
          className="flex flex-wrap gap-0.5 font-mono text-xs"
        >
          <Link
            href={href("")}
            className={cn(
              "rounded px-1.5 py-0.5 hover:bg-muted hover:text-foreground",
              !letter && !q
                ? "bg-foreground text-background hover:bg-foreground hover:text-background"
                : "text-muted-foreground",
            )}
          >
            {t("home.all")}
          </Link>
          {LETTERS.map((l) => (
            <Link
              key={l}
              href={href(l)}
              className={cn(
                "w-6 rounded py-0.5 text-center hover:bg-muted hover:text-foreground",
                letter === l
                  ? "bg-foreground text-background hover:bg-foreground hover:text-background"
                  : "text-muted-foreground",
              )}
            >
              {l}
            </Link>
          ))}
        </nav>

        {libraryMode && !rows.length && !q ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("library.empty")}
          </div>
        ) : !songs?.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {q || letter || filtered ? t("home.noMatch") : t("home.none")}{" "}
            {!q && !letter && !filtered && (
              <Button
                variant="link"
                size="xs"
                className="px-1"
                nativeButton={false}
                render={<Link href="/songs/new" />}
              >
                {t("home.addFirst")}
              </Button>
            )}
          </div>
        ) : (
          <ol className="divide-y font-mono text-[13px]">
            {songs.map((s, i) => (
              <li key={s.id} className="flex items-center gap-1">
                <Link
                  href={`/songs/${s.id}`}
                  className="flex min-w-0 flex-1 items-baseline gap-3 px-2 py-1.5 transition-colors hover:bg-muted/50"
                >
                  <span className="w-6 shrink-0 text-right text-muted-foreground/60 tabular-nums">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-foreground">{s.title}</span>
                    {s.artist && (
                      <span className="text-muted-foreground">
                        {" "}
                        — {s.artist}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                    {!!s.capo && (
                      <span>
                        {t("common.capo")} {s.capo}
                      </span>
                    )}
                    <span className="w-6 text-right font-bold text-chord">
                      {s.key ?? ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}

        {community.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              {t("library.fromCommunity")} · {community.length}
            </h2>
            <ol className="divide-y font-mono text-[13px]">
              {community.map((s) => (
                <li key={s.id} className="flex items-center gap-1">
                  <Link
                    href={`/songs/${s.id}`}
                    className="flex min-w-0 flex-1 items-baseline gap-3 px-2 py-1.5 transition-colors hover:bg-muted/50"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="text-foreground">{s.title}</span>
                      {s.artist && (
                        <span className="text-muted-foreground">
                          {" "}
                          — {s.artist}
                        </span>
                      )}
                    </span>
                    <span className="w-6 shrink-0 text-right text-xs font-bold text-chord">
                      {s.key ?? ""}
                    </span>
                  </Link>
                  <SaveToggle songId={s.id} saved={false} />
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </Container>
  );
}
