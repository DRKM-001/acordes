"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE, getMyOrgs } from "./server";
import type { OrgRole } from "@/lib/types";
import { slugify } from "./slug";

async function remember(slug: string) {
  (await cookies()).set(ORG_COOKIE, slug, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}

/** Context switcher. */
export async function switchOrg(slug: string, next = "/setlists") {
  const orgs = await getMyOrgs();
  if (!orgs.some((o) => o.slug === slug)) return;
  await remember(slug);
  revalidatePath("/", "layout");
  redirect(next);
}

export async function createOrg(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/orgs/new");
  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 60);
  const slug = slugify(String(formData.get("slug") ?? "") || name);
  if (!name) redirect("/orgs/new?error=Name+required");
  if (slug.length < 3)
    redirect("/orgs/new?error=Short+name%2C+try+a+longer+one");
  const { data, error } = await supabase.rpc("create_org", {
    p_slug: slug,
    p_name: name,
  });
  if (error) {
    const msg = /unique|duplicate/i.test(error.message)
      ? "That URL name is taken"
      : error.message;
    redirect(`/orgs/new?error=${encodeURIComponent(msg)}`);
  }
  await remember((data as { slug: string }).slug);
  revalidatePath("/", "layout");
  redirect(`/orgs/${(data as { slug: string }).slug}`);
}

export async function renameOrg(
  orgId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 60);
  if (!name) return;
  await supabase.from("organizations").update({ name }).eq("id", orgId);
  revalidatePath("/", "layout");
  redirect(`/orgs/${slug}?saved=1`);
}

export async function setMemberRole(
  orgId: string,
  slug: string,
  userId: string,
  role: OrgRole,
) {
  if (!["owner", "admin", "member"].includes(role)) return;
  const supabase = await createClient();
  await supabase
    .from("org_members")
    .update({ role })
    .eq("org_id", orgId)
    .eq("user_id", userId);
  revalidatePath(`/orgs/${slug}`);
}

export async function removeMember(
  orgId: string,
  slug: string,
  userId: string,
) {
  const supabase = await createClient();
  await supabase
    .from("org_members")
    .delete()
    .eq("org_id", orgId)
    .eq("user_id", userId);
  revalidatePath(`/orgs/${slug}`);
}

export async function leaveOrg(orgId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("org_members")
    .delete()
    .eq("org_id", orgId)
    .eq("user_id", user.id);
  (await cookies()).delete(ORG_COOKIE);
  revalidatePath("/", "layout");
  redirect("/setlists");
}

export async function createInvite(
  orgId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const role =
    String(formData.get("role") ?? "member") === "admin" ? "admin" : "member";
  await supabase
    .from("org_invites")
    .insert({ org_id: orgId, role, created_by: user?.id ?? null });
  revalidatePath(`/orgs/${slug}`);
}

export async function revokeInvite(token: string, slug: string) {
  const supabase = await createClient();
  await supabase
    .from("org_invites")
    .update({ revoked: true })
    .eq("token", token);
  revalidatePath(`/orgs/${slug}`);
}

export async function deleteOrg(orgId: string) {
  const supabase = await createClient();
  await supabase.from("organizations").delete().eq("id", orgId);
  (await cookies()).delete(ORG_COOKIE);
  revalidatePath("/", "layout");
  redirect("/setlists");
}
