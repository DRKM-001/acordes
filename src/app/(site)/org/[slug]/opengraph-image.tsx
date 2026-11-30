import { createClient } from "@/lib/supabase/server";
import { ogCard, OG_SIZE } from "@/lib/og/card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "acordes";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("organizations")
    .select("id, name, description, kind")
    .eq("slug", slug)
    .maybeSingle<{
      id: string;
      name: string;
      description: string | null;
      kind: string;
    }>();
  if (!o) return ogCard({ kicker: "acordes", title: "acordes" });
  const { data: count } = await supabase.rpc("org_member_count", {
    p_org: o.id,
  });
  const n = (count as number | null) ?? 0;
  return ogCard({
    kicker: o.kind === "artist" ? "Artista" : "Organización",
    title: o.name,
    lines: [
      { text: `${n} ${n === 1 ? "miembro" : "miembros"}`, muted: true },
      {
        text: o.description ?? "Acordes, listas y eventos del grupo",
        muted: true,
      },
    ],
  });
}
