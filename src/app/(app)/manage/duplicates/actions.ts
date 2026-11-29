"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function mergeSongs(formData: FormData) {
  const keeper = String(formData.get("keeper") ?? "");
  const dupes = formData
    .getAll("dupe")
    .map(String)
    .filter((x) => x && x !== keeper);
  if (!keeper || !dupes.length) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("merge_songs", {
    p_keeper: keeper,
    p_dupes: dupes,
  });
  if (error)
    redirect(`/manage/duplicates?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/");
  revalidatePath("/manage");
  revalidatePath("/manage/duplicates");
  redirect(`/manage/duplicates?merged=${dupes.length}`);
}
