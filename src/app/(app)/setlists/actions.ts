"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createSetlist(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/setlists/new");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect("/setlists/new?error=Name+required");
  const event_date = String(formData.get("event_date") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const { data, error } = await supabase
    .from("setlists")
    .insert({ name, event_date, notes, created_by: user.id })
    .select("id")
    .single();
  if (error) redirect(`/setlists/new?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/setlists");
  redirect(`/setlists/${data.id}`);
}

export async function addSongToSetlist(setlistId: string, formData: FormData) {
  const supabase = await createClient();
  const songId = String(formData.get("song_id") ?? "");
  if (!songId) return;

  const { data: existing } = await supabase
    .from("setlist_songs")
    .select("position")
    .eq("setlist_id", setlistId)
    .order("position", { ascending: false })
    .limit(1);
  const position = (existing?.[0]?.position ?? -1) + 1;

  await supabase.from("setlist_songs").insert({ setlist_id: setlistId, song_id: songId, position });
  revalidatePath(`/setlists/${setlistId}`);
}

export async function removeSongFromSetlist(setlistId: string, songId: string) {
  const supabase = await createClient();
  await supabase.from("setlist_songs").delete().eq("setlist_id", setlistId).eq("song_id", songId);
  revalidatePath(`/setlists/${setlistId}`);
}

export async function deleteSetlist(id: string) {
  const supabase = await createClient();
  await supabase.from("setlists").delete().eq("id", id);
  revalidatePath("/setlists");
  revalidatePath("/manage/setlists");
  redirect("/manage/setlists");
}
