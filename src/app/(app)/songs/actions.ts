"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function parseSong(formData: FormData) {
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const num = (k: string) => {
    const v = String(formData.get(k) ?? "").trim();
    return v === "" ? null : Number(v);
  };
  return {
    title: String(formData.get("title") ?? "").trim(),
    artist: String(formData.get("artist") ?? "").trim() || null,
    key: String(formData.get("key") ?? "").trim() || null,
    capo: num("capo") ?? 0,
    tempo: num("tempo"),
    tags,
    content: String(formData.get("content") ?? ""),
    is_public: formData.get("is_public") !== "off",
  };
}

export async function createSong(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/songs/new");

  const song = parseSong(formData);
  if (!song.title) redirect("/songs/new?error=Title+required");

  const { data, error } = await supabase
    .from("songs")
    .insert({ ...song, created_by: user.id })
    .select("id")
    .single();
  if (error) redirect(`/songs/new?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/");
  redirect(`/songs/${data.id}`);
}

export async function updateSong(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/songs/${id}/edit`);

  const song = parseSong(formData);
  if (!song.title) redirect(`/songs/${id}/edit?error=Title+required`);

  const { error } = await supabase.from("songs").update(song).eq("id", id);
  if (error) redirect(`/songs/${id}/edit?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/");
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
