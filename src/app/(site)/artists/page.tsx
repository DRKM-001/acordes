import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { getArtists, initials, topKeys } from "@/lib/artists";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("artists.title") };
}

export default async function ArtistsPage() {
  const { t } = await getT();
  const artists = await getArtists();
  const songs = (n: number) =>
    `${n} ${n === 1 ? t("col.song").toLowerCase() : t("col.songs").toLowerCase()}`;

  return (
    <Container className="max-w-4xl">
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("artists.title")}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">
            {artists.length} · {t("artists.subtitle")}
          </p>
        </div>

        {!artists.length ? (
          <div className="rounded-lg border border-dashed p-10 text-center font-mono text-xs text-muted-foreground">
            {t("artists.none")}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {artists.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/artists/${a.slug}`}
                  className="flex h-full items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                >
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-muted/40 text-base font-semibold">
                    {initials(a.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold tracking-tight">
                      {a.name}
                    </span>
                    <span className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                      <span>{songs(a.songs.length)}</span>
                      {topKeys(a.songs, 3).map((k) => (
                        <span key={k} className="font-bold text-chord">
                          {k}
                        </span>
                      ))}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Container>
  );
}
