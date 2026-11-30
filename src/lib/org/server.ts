import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { Organization, OrgRole } from "@/lib/types";

export const ORG_COOKIE = "org";

export type OrgWithRole = Organization & { role: OrgRole };

/** All orgs the signed-in user belongs to (personal first, then by name). */
export async function getMyOrgs(): Promise<OrgWithRole[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("org_members")
    .select(
      "role, organizations(id, slug, name, avatar_url, is_personal, kind, created_by, created_at, updated_at)",
    )
    .eq("user_id", user.id)
    .returns<{ role: OrgRole; organizations: Organization | null }[]>();
  const orgs = (data ?? [])
    .filter((r) => r.organizations)
    .map((r) => ({ ...(r.organizations as Organization), role: r.role }));
  orgs.sort(
    (a, b) =>
      Number(b.is_personal) - Number(a.is_personal) ||
      a.name.localeCompare(b.name),
  );
  return orgs;
}

/** The org the user is currently "in": cookie if valid, else their personal org, else the first one. */
export async function getCurrentOrg(
  orgs?: OrgWithRole[],
): Promise<OrgWithRole | null> {
  const list = orgs ?? (await getMyOrgs());
  if (!list.length) return null;
  const slug = (await cookies()).get(ORG_COOKIE)?.value;
  return (
    list.find((o) => o.slug === slug) ??
    list.find((o) => o.is_personal) ??
    list[0]
  );
}

export const isAdmin = (role: OrgRole | null | undefined) =>
  role === "owner" || role === "admin";
