import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { ListPlus, Clock3 } from "lucide-react";
import { Container } from "@/components/container";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { CopyIconButton } from "@/components/copy-icon-button";
import { createClient } from "@/lib/supabase/server";
import { findArtistProfile, getArtist, initials, topKeys } from "@/lib/artists";
import { getT } from "@/lib/i18n/server";
import { setlistFromArtist } from "@/app/(app)/setlists/actions";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

export async function generateMetadata({
  params,
}: PageProps<"/artists/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArtist(slug);
  if (!a) return { title: "Artist" };
  const description = `${a.songs.length} ${a.songs.length === 1 ? "canción" : "canciones"} — ${a.songs
    .slice(0, 5)
    .map((s) => s.title)
    .join(" · ")}`;
  return {
    title: a.name,
    description,
    openGraph: { title: a.name, description, url: `/artists/${slug}` },
    twitter: { card: "summary_large_image", title: a.name, description },
  };
}

export default async function ArtistPage({
  params,
}: PageProps<"/artists/[slug]">) {
  const { slug } = await params;
  const { t } = await getT();
  const a = await getArtist(slug);
  if (!a) notFound();
  // A real artist profile exists for this name → that's the artist's page.
  const profile = await findArtistProfile(a.name);
  if (profile) redirect(`/org/${profile.slug}`);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const keys = topKeys(a.songs);
  const n = a.songs.length;
  const url = `${SITE.replace(/^https?:\/\//, "")}/artists/${slug}`;

  return (
    <Container className="max-w-3xl">
      <div className="space-y-6">
        <BackLink href="/artists" label={t("artists.all")} className="-mb-3" />

        <div className="flex items-start gap-4">
          <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl border bg-muted/40 text-2xl font-semibold">
            {initials(a.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              {t("artist.kicker")}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">{a.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
              <span>
                {n}{" "}
                {n === 1
                  ? t("col.song").toLowerCase()
                  : t("col.songs").toLowerCase()}
              </span>
              {keys.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  {t("artist.keys")}
                  {keys.map((k) => (
                    <span key={k} className="font-bold text-chord">
                      {k}
                    </span>
                  ))}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                {url}
                <CopyIconButton
                  text={`https://${url}`}
                  label={t("artist.copyLink")}
                />
              </span>
            </div>
          </div>
        </div>

        {user && (
          <form action={setlistFromArtist.bind(null, slug)}>
            <Button type="submit" size="sm" variant="outline">
              <ListPlus className="size-4" /> {t("artist.makeList")}
            </Button>
          </form>
        )}

        <ol className="divide-y rounded-lg border font-mono text-[13px]">
          {a.songs.map((s, i) => (
            <li key={s.id}>
              <Link
                href={`/songs/${s.id}`}
                className="flex items-baseline gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50"
              >
                <span className="w-5 shrink-0 text-right text-muted-foreground/60 tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-foreground">
                    {s.title}
                  </span>
                  {!!s.tags?.length && (
                    <span className="block truncate text-[11px] text-muted-foreground/80">
                      {s.tags.map((x) => `#${x}`).join(" ")}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
                  {!!s.tempo && (
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      <Clock3 className="size-3" /> {s.tempo}
                    </span>
                  )}
                  {!!s.capo && (
                    <span>
                      {t("common.capo")} {s.capo}
                    </span>
                  )}
                  <span className="w-7 text-right font-bold text-chord">
                    {s.key ?? ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Container>
  );
}
