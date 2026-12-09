"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Bookmark a song into your library (no-op if already saved or signed out). */
export async function saveSong(songId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !songId) return;
  await supabase
    .from("song_saves")
    .upsert(
      { user_id: user.id, song_id: songId },
      { onConflict: "user_id,song_id", ignoreDuplicates: true },
    );
  revalidatePath("/");
  revalidatePath(`/songs/${songId}`);
}

export async function unsaveSong(songId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !songId) return;
  await supabase
    .from("song_saves")
    .delete()
    .eq("user_id", user.id)
    .eq("song_id", songId);
  revalidatePath("/");
  revalidatePath(`/songs/${songId}`);
}
