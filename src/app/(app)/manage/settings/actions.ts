"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/manage/settings");

  const display_name =
    String(formData.get("display_name") ?? "")
      .trim()
      .slice(0, 60) || null;
  const avatar = formData.get("avatar");
  const bio =
    String(formData.get("bio") ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160) || null;
  const update: {
    display_name: string | null;
    bio: string | null;
    avatar_url?: string;
  } = { display_name, bio };

  if (avatar instanceof File && avatar.size > 0) {
    if (!avatar.type.startsWith("image/"))
      redirect("/manage/settings?error=Avatar+must+be+an+image");
    if (avatar.size > MAX_AVATAR_BYTES)
      redirect("/manage/settings?error=Avatar+must+be+under+2MB");
    const ext =
      (avatar.name.split(".").pop() || "png")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "png";
    const path = `${user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("avatars")
      .upload(path, avatar, {
        upsert: true,
        contentType: avatar.type,
        cacheControl: "3600",
      });
    if (upErr)
      redirect(`/manage/settings?error=${encodeURIComponent(upErr.message)}`);
    const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
    update.avatar_url = `${pub.publicUrl}?v=${Date.now()}`;
  }

  const { error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", user.id);
  if (error)
    redirect(`/manage/settings?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/", "layout");
  redirect(`/manage/settings?saved=${Date.now()}`);
}

export async function removeAvatar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/manage/settings");

  const { data: files } = await supabase.storage.from("avatars").list(user.id);
  if (files?.length) {
    await supabase.storage
      .from("avatars")
      .remove(files.map((f) => `${user.id}/${f.name}`));
  }
  await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", user.id);
  revalidatePath("/", "layout");
  redirect(`/manage/settings?saved=${Date.now()}`);
}
