import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Song ids the user has saved. `null` when saves can't be read (e.g. the table isn't there yet):
 * callers then treat every song as part of the library, so nobody ever sees an empty list by mistake.
 */
export async function getSavedIds(
  supabase: SupabaseClient,
  userId: string | null | undefined,
): Promise<Set<string> | null> {
  if (!userId) return new Set();
  const { data, error } = await supabase
    .from("song_saves")
    .select("song_id")
    .eq("user_id", userId)
    .limit(5000)
    .returns<{ song_id: string }[]>();
  if (error) return null;
  return new Set((data ?? []).map((r) => r.song_id));
}

/** Library = created by me, saved by me, or belonging to one of my groups/artists. */
export function inLibrary(
  song: { id: string; created_by?: string | null; org_id?: string | null },
  userId: string | null | undefined,
  saved: Set<string> | null,
  orgIds: Set<string>,
) {
  if (saved === null) return true;
  return (
    (!!userId && song.created_by === userId) ||
    saved.has(song.id) ||
    (!!song.org_id && orgIds.has(song.org_id))
  );
}

/** Picker items: your library first, then the rest of the community — each with its heading. */
export async function librarySections<
  S extends { id: string; created_by?: string | null; org_id?: string | null },
>(
  supabase: SupabaseClient,
  userId: string | null | undefined,
  songs: S[],
  labels: { library: string; community: string },
): Promise<(S & { section: string })[]> {
  const saved = await getSavedIds(supabase, userId);
  if (saved === null)
    return songs.map((s) => ({ ...s, section: labels.library }));
  const { data } = await supabase
    .from("org_members")
    .select("org_id")
    .eq("user_id", userId ?? "")
    .returns<{ org_id: string }[]>();
  const orgIds = new Set((data ?? []).map((r) => r.org_id));
  const mine: (S & { section: string })[] = [];
  const rest: (S & { section: string })[] = [];
  for (const s of songs)
    (inLibrary(s, userId, saved, orgIds) ? mine : rest).push({
      ...s,
      section: inLibrary(s, userId, saved, orgIds)
        ? labels.library
        : labels.community,
    });
  return [...mine, ...rest];
}

/** Adding a song to a set list or event also keeps it in your library (best effort). */
export async function keepInLibrary(supabase: SupabaseClient, songId: string) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("song_saves")
    .upsert(
      { user_id: user.id, song_id: songId },
      { onConflict: "user_id,song_id", ignoreDuplicates: true },
    );
}
