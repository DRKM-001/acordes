import { createClient } from "@/lib/supabase/server";

import { artistSlug } from "@/lib/artist-slug";

export { artistSlug };

export type ArtistSong = {
  id: string;
  title: string;
  artist: string;
  key: string | null;
  capo: number | null;
  tempo: number | null;
  tags: string[] | null;
};

export type Artist = {
  slug: string;
  /** Most common spelling among its songs. */
  name: string;
  songs: ArtistSong[];
};

/**
 * Artists are derived from the songs' artist text (no table yet): spellings that only differ by
 * case or accents group together. Fine at this size; becomes a real table with artist profiles later.
 */
export async function getArtists(): Promise<Artist[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("songs")
    .select("id, title, artist, key, capo, tempo, tags")
    .not("artist", "is", null)
    .order("title")
    .limit(2000)
    .returns<ArtistSong[]>();
  const map = new Map<
    string,
    { names: Map<string, number>; songs: ArtistSong[] }
  >();
  for (const s of data ?? []) {
    const name = s.artist?.trim();
    if (!name) continue;
    const slug = artistSlug(name);
    if (!slug) continue;
    const a = map.get(slug) ?? {
      names: new Map<string, number>(),
      songs: [] as ArtistSong[],
    };
    a.names.set(name, (a.names.get(name) ?? 0) + 1);
    a.songs.push(s);
    map.set(slug, a);
  }
  return [...map.entries()]
    .map(([slug, a]) => ({
      slug,
      name: [...a.names.entries()].sort((x, y) => y[1] - x[1])[0][0],
      songs: a.songs,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function getArtist(slug: string) {
  return (await getArtists()).find((a) => a.slug === slug) ?? null;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** Keys used, most common first. */
export function topKeys(songs: ArtistSong[], n = 4) {
  const c = new Map<string, number>();
  for (const s of songs) if (s.key) c.set(s.key, (c.get(s.key) ?? 0) + 1);
  return [...c.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);
}

/** The artist profile (an org of kind "artist") whose name matches this artist text, if any. */
export async function findArtistProfile(name: string | null | undefined) {
  if (!name?.trim()) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("organizations")
    .select("slug, name")
    .eq("kind", "artist")
    .returns<{ slug: string; name: string }[]>();
  const want = artistSlug(name);
  return (data ?? []).find((o) => artistSlug(o.name) === want) ?? null;
}
