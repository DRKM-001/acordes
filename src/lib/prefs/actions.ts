"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Save (or clear, when both are null) this user's own key/capo for a song. */
export async function saveSongPref(
  songId: string,
  key: string | null,
  capo: number | null,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const c = capo == null ? null : Math.max(0, Math.min(11, Math.round(capo)));
  if (key == null && c == null) {
    await supabase
      .from("song_prefs")
      .delete()
      .eq("user_id", user.id)
      .eq("song_id", songId);
  } else {
    await supabase
      .from("song_prefs")
      .upsert({
        user_id: user.id,
        song_id: songId,
        key,
        capo: c,
        updated_at: new Date().toISOString(),
      });
  }
  revalidatePath(`/songs/${songId}`);
}
