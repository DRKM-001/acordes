import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { getT } from "@/lib/i18n/server";
import { findArtistProfile } from "@/lib/artists";
import { SaveToggle } from "@/components/save-toggle";
import { getSavedIds } from "@/lib/library/server";
import type { Metadata } from "next";
import { Container } from "@/components/container";
import { createClient } from "@/lib/supabase/server";
import { ChordSheet } from "@/components/chord-sheet";
import { getSongPrefs } from "@/lib/prefs/server";
import { saveSongPref } from "@/lib/prefs/actions";
import { semitonesBetween } from "@/lib/chords";
import type { Song } from "@/lib/types";

export async function generateMetadata({
  params,
}: PageProps<"/songs/[id]">): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: song } = await supabase
    .from("songs")
    .select("title, artist, key, capo")
    .eq("id", id)
    .maybeSingle<Pick<Song, "title" | "artist" | "key" | "capo">>();
  if (!song) return { title: "Song" };
  const bits = [
    song.artist,
    song.key ? `Key ${song.key}` : null,
    song.capo ? `Capo ${song.capo}` : null,
  ].filter(Boolean);
  const description = bits.length ? bits.join(" · ") : "Chord sheet on acordes";
  return {
    title: song.title,
    description,
    alternates: { canonical: `/songs/${id}` },
    openGraph: {
      type: "music.song",
      title: song.title,
      description,
      url: `/songs/${id}`,
    },
    twitter: {
      card: "summary_large_image",
      title: song.title,
      description,
    },
  };
}

export default async function SongPage({ params }: PageProps<"/songs/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: song },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase.from("songs").select("*").eq("id", id).single<Song>(),
    supabase.auth.getUser(),
  ]);
  if (!song) notFound();
  const canEdit =
    !!user &&
    (user.id === song.created_by ||
      (!!song.org_id &&
        !!(
          await supabase
            .from("org_members")
            .select("user_id")
            .eq("org_id", song.org_id)
            .eq("user_id", user.id)
            .maybeSingle()
        ).data));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicComposition",
    name: song.title,
    ...(song.artist
      ? { composer: { "@type": "Person", name: song.artist } }
      : {}),
    ...(song.key ? { musicalKey: song.key } : {}),
    ...(song.tags?.length ? { keywords: song.tags.join(", ") } : {}),
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io"}/songs/${song.id}`,
    inLanguage: "es",
    isAccessibleForFree: true,
  };

  const pref = (await getSongPrefs([song.id])).get(song.id) ?? null;
  const { t } = await getT();
  const profile = await findArtistProfile(song.artist);
  const {
    data: { user: me },
  } = await supabase.auth.getUser();

  return (
    <Container>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="mx-auto max-w-2xl">
        <BackLink href="/" label={t("nav.songs")} className="mb-2" />
        <ChordSheet
          title={song.title}
          artist={song.artist}
          artistHref={profile ? `/org/${profile.slug}` : undefined}
          tags={song.tags}
          content={song.content}
          songKey={song.key}
          capo={song.capo}
          scripture={song.scripture}
          tempo={song.tempo}
          timeSig={song.time_sig}
          referenceUrl={song.reference_url}
          notes={song.notes}
          editHref={canEdit ? `/songs/${song.id}/edit` : null}
          titleExtra={
            user && !canEdit ? (
              <SaveToggle
                songId={song.id}
                saved={!!(await getSavedIds(supabase, user.id))?.has(song.id)}
              />
            ) : null
          }
          sharePath={`/songs/${song.id}`}
          initialSemitones={
            pref?.key ? semitonesBetween(song.key, pref.key) : 0
          }
          initialCapo={pref?.capo ?? null}
          savedPref={pref ? { key: pref.key, capo: pref.capo } : null}
          savePref={me ? saveSongPref.bind(null, song.id) : undefined}
        />
      </article>
    </Container>
  );
}
