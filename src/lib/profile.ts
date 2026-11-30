import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import type { Viewer } from "@/lib/viewer";

export type { Viewer } from "@/lib/viewer";

/** The signed-in user plus their profile, or null. */
export async function getViewer(): Promise<Viewer | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url, bio, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle<Profile>();
  return {
    id: user.id,
    email: user.email ?? null,
    name: profile?.display_name || user.email?.split("@")[0] || "You",
    avatarUrl: profile?.avatar_url ?? null,
    bio: profile?.bio ?? null,
  };
}
