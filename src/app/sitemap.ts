import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  const { data: songs } = await supabase
    .from("songs")
    .select("id, updated_at")
    .eq("is_public", true)
    .order("updated_at", { ascending: false })
    .limit(5000)
    .returns<{ id: string; updated_at: string }[]>();
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...(songs ?? []).map((s) => ({
      url: `${SITE_URL}/songs/${s.id}`,
      lastModified: new Date(s.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
