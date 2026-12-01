"use server";

import { redirect } from "next/navigation";
import { normalizeContent } from "@/lib/chords";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SongActionState = {
  error?: string | null;
  duplicate?: { id: string; title: string } | null;
};

function parseSong(formData: FormData) {
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const num = (k: string) => {
    const v = String(formData.get(k) ?? "").trim();
    return v === "" ? null : Number(v);
  };
  const str = (k: string) => String(formData.get(k) ?? "").trim();
  return {
    title: String(formData.get("title") ?? "").trim(),
    artist: String(formData.get("artist") ?? "").trim() || null,
    key: String(formData.get("key") ?? "").trim() || null,
    capo: num("capo") ?? 0,
    tempo: num("tempo"),
    time_sig: /^\d{1,2}\/\d{1,2}$/.test(str("time_sig"))
      ? str("time_sig")
      : null,
    tags,
    // Pasted "chords over lyrics" is converted to inline [Chord]s so transposing works.
    content: normalizeContent(String(formData.get("content") ?? "")),
    scripture: String(formData.get("scripture") ?? "").trim() || null,
    ccli: String(formData.get("ccli") ?? "").trim() || null,
    reference_url: (() => {
      const v = String(formData.get("reference_url") ?? "").trim();
      if (!v) return null;
      return /^https?:\/\//i.test(v) ? v : `https://${v}`;
    })(),
    notes: String(formData.get("notes") ?? "").trim() || null,
    is_public: formData.get("is_public") !== null,
    org_id: str("org_id") || null,
  };
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Another song (visible to this user) with the same title, if any. */
async function findDuplicate(
  supabase: Awaited<ReturnType<typeof createClient>>,
  title: string,
  excludeId?: string,
) {
  const { data } = await supabase
    .from("songs")
    .select("id, title")
    .ilike("title", title.trim())
    .limit(5);
  return (
    (data ?? []).find(
      (s) => s.id !== excludeId && norm(s.title) === norm(title),
    ) ?? null
  );
}

export async function createSong(
  _prev: SongActionState,
  formData: FormData,
): Promise<SongActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/songs/new");

  const song = parseSong(formData);
  if (!song.title) return { error: "Title required" };

  if (formData.get("allow_duplicate") !== "1") {
    const dup = await findDuplicate(supabase, song.title);
    if (dup) return { duplicate: dup };
  }

  const { data, error } = await supabase
    .from("songs")
    .insert({ ...song, created_by: user.id })
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/manage");
  redirect(`/songs/${data.id}`);
}

export async function updateSong(
  id: string,
  _prev: SongActionState,
  formData: FormData,
): Promise<SongActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/songs/${id}/edit`);

  const song = parseSong(formData);
  if (!song.title) return { error: "Title required" };

  if (formData.get("allow_duplicate") !== "1") {
    const dup = await findDuplicate(supabase, song.title, id);
    if (dup) return { duplicate: dup };
  }

  const { error } = await supabase.from("songs").update(song).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/manage");
  revalidatePath(`/songs/${id}`);
  redirect(`/songs/${id}`);
}

export async function deleteSong(id: string) {
  const supabase = await createClient();
  await supabase.from("songs").delete().eq("id", id);
  revalidatePath("/");
  revalidatePath("/manage");
  redirect("/manage");
}
