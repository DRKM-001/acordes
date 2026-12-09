"use server";

import { redirect } from "next/navigation";
import { keepInLibrary } from "@/lib/library/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/org/server";
import { getArtist } from "@/lib/artists";

export async function createSetlist(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/setlists/new");

  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect("/setlists/new?error=Name+required");
  const event_date = String(formData.get("event_date") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  const org = await getCurrentOrg();
  if (!org) redirect("/org/new?error=Create+or+join+an+organization+first");

  const { data, error } = await supabase
    .from("setlists")
    .insert({ name, event_date, notes, created_by: user.id, org_id: org.id })
    .select("id")
    .single();
  if (error)
    redirect(`/setlists/new?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/setlists");
  redirect(`/setlists/${data.id}`);
}

/** Rename / change date / notes. */
export async function updateSetlist(id: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const supabase = await createClient();
  await supabase
    .from("setlists")
    .update({
      name,
      event_date: String(formData.get("event_date") ?? "").trim() || null,
      notes: String(formData.get("notes") ?? "").trim() || null,
    })
    .eq("id", id);
  revalidatePath(`/setlists/${id}`);
  revalidatePath("/setlists");
}

export async function addSongToSetlist(setlistId: string, formData: FormData) {
  return addSongIdToSetlist(setlistId, String(formData.get("song_id") ?? ""));
}

export async function addSongIdToSetlist(setlistId: string, songId: string) {
  const supabase = await createClient();
  if (!songId) return;

  const { data: existing } = await supabase
    .from("setlist_songs")
    .select("position")
    .eq("setlist_id", setlistId)
    .order("position", { ascending: false })
    .limit(1);
  const position = (existing?.[0]?.position ?? -1) + 1;

  await supabase
    .from("setlist_songs")
    .insert({ setlist_id: setlistId, song_id: songId, position });
  await keepInLibrary(supabase, songId);
  revalidatePath(`/setlists/${setlistId}`);
}

export async function removeSongFromSetlist(setlistId: string, songId: string) {
  const supabase = await createClient();
  await supabase
    .from("setlist_songs")
    .delete()
    .eq("setlist_id", setlistId)
    .eq("song_id", songId);
  revalidatePath(`/setlists/${setlistId}`);
}

/** Undo for a removal: put the song back at its old position with its old key. */
export async function restoreSongToSetlist(
  setlistId: string,
  songId: string,
  position: number,
  keyOverride: string | null,
) {
  const supabase = await createClient();
  await supabase.from("setlist_songs").insert({
    setlist_id: setlistId,
    song_id: songId,
    position,
    key_override: keyOverride,
  });
  revalidatePath(`/setlists/${setlistId}`);
}

/** Move a set list to another of the user's orgs (RLS checks membership of both). */
export async function moveSetlist(id: string, formData: FormData) {
  const orgId = String(formData.get("org_id") ?? "");
  if (!orgId) return;
  const supabase = await createClient();
  await supabase.from("setlists").update({ org_id: orgId }).eq("id", id);
  revalidatePath(`/setlists/${id}`);
  revalidatePath("/setlists");
}

/** From a card's ⋯ menu: move without leaving the page. */
export async function moveSetlistTo(id: string, orgId: string) {
  const supabase = await createClient();
  await supabase.from("setlists").update({ org_id: orgId }).eq("id", id);
  revalidatePath("/setlists");
  revalidatePath("/org", "layout");
}

/** From a card's ⋯ menu: delete and stay on the page. */
export async function deleteSetlistHere(id: string) {
  const supabase = await createClient();
  await supabase.from("setlists").delete().eq("id", id);
  revalidatePath("/setlists");
  revalidatePath("/org", "layout");
}

export async function deleteSetlist(id: string) {
  const supabase = await createClient();
  await supabase.from("setlists").delete().eq("id", id);
  revalidatePath("/setlists");
  redirect("/setlists");
}

const KEYS = [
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
function cleanKey(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const m = s.match(/^([A-G](?:#|b)?)(m?)$/);
  if (!m || !KEYS.includes(m[1])) return null;
  return m[1] + m[2];
}

/** Set one song's key within a set list (null = use the song's own key). */
export async function setSongKeyInSetlist(
  setlistId: string,
  songId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const key_override = cleanKey(formData.get("key"));
  await supabase
    .from("setlist_songs")
    .update({ key_override })
    .eq("setlist_id", setlistId)
    .eq("song_id", songId);
  revalidatePath(`/setlists/${setlistId}`);
}

/** Set every song in the set list to the same key (null = reset all to original). */
export async function setAllKeysInSetlist(
  setlistId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const key_override = cleanKey(formData.get("key"));
  await supabase
    .from("setlist_songs")
    .update({ key_override })
    .eq("setlist_id", setlistId);
  revalidatePath(`/setlists/${setlistId}`);
}

/** Link sharing: anyone with the URL can view/play (no sign-in). */
export async function setSetlistPublic(setlistId: string, isPublic: boolean) {
  const supabase = await createClient();
  await supabase
    .from("setlists")
    .update({ is_public: isPublic })
    .eq("id", setlistId);
  revalidatePath(`/setlists/${setlistId}`);
  revalidatePath("/setlists");
}

/** Persist a new order (ids = song ids in their new sequence). */
export async function reorderSetlist(
  setlistId: string,
  orderedSongIds: string[],
) {
  const supabase = await createClient();
  await Promise.all(
    orderedSongIds.map((songId, pos) =>
      supabase
        .from("setlist_songs")
        .update({ position: pos })
        .eq("setlist_id", setlistId)
        .eq("song_id", songId),
    ),
  );
  revalidatePath(`/setlists/${setlistId}`);
}

/** One tap from an artist page: a new set list in the current group with all their songs. */
export async function setlistFromArtist(slug: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/artists/${slug}`);
  const artist = await getArtist(slug);
  if (!artist) redirect("/artists");
  const org = await getCurrentOrg();
  if (!org) redirect("/org/new?error=Create+or+join+an+organization+first");

  const { data, error } = await supabase
    .from("setlists")
    .insert({ name: artist.name, created_by: user.id, org_id: org.id })
    .select("id")
    .single();
  if (error || !data) redirect(`/artists/${slug}`);
  await supabase.from("setlist_songs").insert(
    artist.songs.map((s, position) => ({
      setlist_id: data.id,
      song_id: s.id,
      position,
    })),
  );
  revalidatePath("/setlists");
  redirect(`/setlists/${data.id}`);
}
