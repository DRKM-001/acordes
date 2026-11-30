import { createClient } from "@/lib/supabase/server";

export type SongPref = {
  song_id: string;
  key: string | null;
  capo: number | null;
};

/** The signed-in user's key/capo for the given songs, keyed by song id. */
export async function getSongPrefs(
  songIds: string[],
): Promise<Map<string, SongPref>> {
  if (!songIds.length) return new Map();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Map();
  const { data } = await supabase
    .from("song_prefs")
    .select("song_id, key, capo")
    .eq("user_id", user.id)
    .in("song_id", songIds)
    .returns<SongPref[]>();
  return new Map((data ?? []).map((p) => [p.song_id, p]));
}
