"use server";

import { validTz, zonedToUtc } from "@/lib/tz";
import { keepInLibrary } from "@/lib/library/server";
import { getTz } from "@/lib/tz-server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/org/server";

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

function readFields(formData: FormData, fallbackTz: string) {
  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 120);
  const date = String(formData.get("date") ?? "").trim();
  const time = String(formData.get("time") ?? "").trim();
  // The browser sends its IANA zone; the wall time is converted in that zone (DST-safe).
  const tz = validTz(String(formData.get("tzname") ?? "").trim() || fallbackTz);
  let starts_at: string | null = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    starts_at = zonedToUtc(
      date,
      /^\d{2}:\d{2}$/.test(time) ? time : "00:00",
      tz,
    );
  }
  const place =
    String(formData.get("place") ?? "")
      .trim()
      .slice(0, 200) || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  return { name, starts_at, place, notes };
}

export async function createEvent(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/events/new");
  const org = await getCurrentOrg();
  if (!org) redirect("/org/new?error=Create+or+join+an+organization+first");
  const f = readFields(formData, await getTz());
  if (!f.name) redirect("/events/new?error=Name+required");
  const { data, error } = await supabase
    .from("events")
    .insert({ ...f, org_id: org.id, created_by: user.id })
    .select("id")
    .single();
  if (error) redirect(`/events/new?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/events");
  redirect(`/events/${data.id}`);
}

export async function updateEvent(id: string, formData: FormData) {
  const supabase = await createClient();
  const f = readFields(formData, await getTz());
  if (!f.name) return;
  await supabase.from("events").update(f).eq("id", id);
  revalidatePath(`/events/${id}`);
  revalidatePath("/events");
}

export async function deleteEvent(id: string) {
  const supabase = await createClient();
  await supabase.from("events").delete().eq("id", id);
  revalidatePath("/events");
  redirect("/events");
}

export async function setEventPublic(id: string, isPublic: boolean) {
  const supabase = await createClient();
  await supabase.from("events").update({ is_public: isPublic }).eq("id", id);
  revalidatePath(`/events/${id}`);
  revalidatePath("/events");
}

async function nextPosition(eventId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("event_items")
    .select("position")
    .eq("event_id", eventId)
    .order("position", { ascending: false })
    .limit(1);
  return (data?.[0]?.position ?? -1) + 1;
}

export async function addSetlistToEvent(eventId: string, formData: FormData) {
  return addSetlistIdToEvent(eventId, String(formData.get("setlist_id") ?? ""));
}

export async function addSetlistIdToEvent(eventId: string, setlistId: string) {
  if (!setlistId) return;
  const supabase = await createClient();
  await supabase.from("event_items").insert({
    event_id: eventId,
    setlist_id: setlistId,
    position: await nextPosition(eventId),
  });
  revalidatePath(`/events/${eventId}`);
}

export async function addSongToEvent(eventId: string, formData: FormData) {
  return addSongIdToEvent(eventId, String(formData.get("song_id") ?? ""));
}

export async function addSongIdToEvent(eventId: string, songId: string) {
  if (!songId) return;
  const supabase = await createClient();
  await supabase.from("event_items").insert({
    event_id: eventId,
    song_id: songId,
    position: await nextPosition(eventId),
  });
  await keepInLibrary(supabase, songId);
  revalidatePath(`/events/${eventId}`);
}

export async function removeEventItem(eventId: string, itemId: string) {
  const supabase = await createClient();
  await supabase.from("event_items").delete().eq("id", itemId);
  revalidatePath(`/events/${eventId}`);
}

/** Undo for a removal: re-insert the program item as it was. */
export async function restoreEventItem(
  eventId: string,
  item: {
    setlist_id: string | null;
    song_id: string | null;
    position: number;
    key_override: string | null;
  },
) {
  const supabase = await createClient();
  await supabase.from("event_items").insert({ event_id: eventId, ...item });
  revalidatePath(`/events/${eventId}`);
}

export async function moveEventItem(
  eventId: string,
  itemId: string,
  dir: -1 | 1,
) {
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("event_items")
    .select("id, position")
    .eq("event_id", eventId)
    .order("position");
  if (!items) return;
  const i = items.findIndex((x) => x.id === itemId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return;
  // Renumber everything so positions are dense, then swap.
  const order = items.map((x) => x.id);
  [order[i], order[j]] = [order[j], order[i]];
  await Promise.all(
    order.map((id, pos) =>
      supabase.from("event_items").update({ position: pos }).eq("id", id),
    ),
  );
  revalidatePath(`/events/${eventId}`);
}

export async function setEventItemKey(
  eventId: string,
  itemId: string,
  formData: FormData,
) {
  const supabase = await createClient();
  await supabase
    .from("event_items")
    .update({ key_override: cleanKey(formData.get("key")) })
    .eq("id", itemId);
  revalidatePath(`/events/${eventId}`);
}

/** Persist a new program order (ids = event_items ids). */
export async function reorderEvent(eventId: string, orderedItemIds: string[]) {
  const supabase = await createClient();
  await Promise.all(
    orderedItemIds.map((id, pos) =>
      supabase.from("event_items").update({ position: pos }).eq("id", id),
    ),
  );
  revalidatePath(`/events/${eventId}`);
}
