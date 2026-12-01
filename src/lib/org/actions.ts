"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ORG_COOKIE, getMyOrgs } from "./server";
import type { OrgRole } from "@/lib/types";
import { slugify } from "./slug";
import { emailTemplate, sendEmail } from "@/lib/email";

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
  if (!user) redirect("/login?next=/org/new");
  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 60);
  const slug = slugify(String(formData.get("slug") ?? "") || name);
  if (!name) redirect("/org/new?error=Name+required");
  if (slug.length < 3)
    redirect("/org/new?error=Short+name%2C+try+a+longer+one");
  const { data, error } = await supabase.rpc("create_org", {
    p_slug: slug,
    p_name: name,
  });
  if (error) {
    const msg = /unique|duplicate/i.test(error.message)
      ? "That URL name is taken"
      : error.message;
    redirect(`/org/new?error=${encodeURIComponent(msg)}`);
  }
  const created = data as { id?: string; slug: string };
  if (formData.get("kind") === "artist") {
    await supabase
      .from("organizations")
      .update({ kind: "artist" })
      .eq("slug", created.slug);
  }
  await remember(created.slug);
  revalidatePath("/", "layout");
  redirect(`/org/${created.slug}`);
}

/**
 * "Activar modo artista": one tap creates your artist profile from your own profile
 * (name, photo, bio), with you as owner, and opens it.
 */
export async function activateArtistMode() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/manage/settings");
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, bio")
    .eq("id", user.id)
    .maybeSingle<{
      display_name: string | null;
      avatar_url: string | null;
      bio: string | null;
    }>();
  const name = (profile?.display_name || user.email?.split("@")[0] || "Artista")
    .trim()
    .slice(0, 60);
  const base = slugify(name) || "artista";
  let created: { slug: string } | null = null;
  // The address may be taken: try name, then name-2, name-3 …
  for (let n = 1; n <= 6 && !created; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (slug.length < 3) continue;
    const { data, error } = await supabase.rpc("create_org", {
      p_slug: slug,
      p_name: name,
    });
    if (!error) created = data as { slug: string };
    else if (!/unique|duplicate/i.test(error.message))
      redirect(`/manage/settings?error=${encodeURIComponent(error.message)}`);
  }
  if (!created) redirect("/org/new?kind=artist&error=That+URL+name+is+taken");
  await supabase
    .from("organizations")
    .update({
      kind: "artist",
      description: profile?.bio?.slice(0, 200) || null,
      avatar_url: profile?.avatar_url || null,
    })
    .eq("slug", created.slug);
  await remember(created.slug);
  revalidatePath("/", "layout");
  redirect(`/org/${created.slug}`);
}

export async function renameOrg(orgId: string, rawName: string) {
  const supabase = await createClient();
  const name = rawName.trim().slice(0, 60);
  if (!name) return;
  await supabase.from("organizations").update({ name }).eq("id", orgId);
  revalidatePath("/", "layout");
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
  revalidatePath(`/org/${slug}`);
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
  revalidatePath(`/org/${slug}`);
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
  const { error } = await supabase
    .from("org_invites")
    .insert({ org_id: orgId, role, created_by: user?.id ?? null });
  if (error) throw new Error(`Could not create invite: ${error.message}`);
  revalidatePath(`/org/${slug}`);
}

export async function revokeInvite(token: string, slug: string) {
  const supabase = await createClient();
  await supabase
    .from("org_invites")
    .update({ revoked: true })
    .eq("token", token);
  revalidatePath(`/org/${slug}`);
}

export async function deleteOrg(orgId: string) {
  const supabase = await createClient();
  await supabase.from("organizations").delete().eq("id", orgId);
  (await cookies()).delete(ORG_COOKIE);
  revalidatePath("/", "layout");
  redirect("/setlists");
}

/** Email someone a join link (creates a fresh invite token for them). */
export async function inviteByEmail(
  orgId: string,
  slug: string,
  orgName: string,
  formData: FormData,
) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role =
    String(formData.get("role") ?? "member") === "admin" ? "admin" : "member";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    redirect(`/org/${slug}?invite=invalid`);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: inv, error } = await supabase
    .from("org_invites")
    .insert({ org_id: orgId, role, created_by: user?.id ?? null, email })
    .select("token")
    .single();
  if (error || !inv) redirect(`/org/${slug}?invite=error`);
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io"}/join/${inv.token}`;
  try {
    await sendEmail({
      to: email,
      subject: `Te invitaron a ${orgName} · acordes`,
      html: emailTemplate({
        es: `Te invitaron a unirte a <strong>${orgName}</strong> en acordes — las listas y eventos del grupo. Acepta la invitación; si no tienes cuenta, crea una con este correo.`,
        cta: "Aceptar invitación",
        url,
        foot: "El enlace caduca en 30 días. Si no esperabas esta invitación, puedes ignorar este mensaje.",
        en: `You've been invited to join ${orgName} on acordes:`,
        ctaEn: "accept invitation",
        footEn:
          "The link expires in 30 days. If you weren't expecting this, you can ignore this message.",
      }),
    });
  } catch (e) {
    redirect(
      `/org/${slug}?invite=error&m=${encodeURIComponent(e instanceof Error ? e.message : "failed")}`,
    );
  }
  revalidatePath(`/org/${slug}`);
  redirect(`/org/${slug}?invite=sent&to=${encodeURIComponent(email)}`);
}

/** Upload/replace an org's image (admins). Stored at avatars/org-<id>/image.jpg. */
export async function setOrgImage(
  orgId: string,
  slug: string,
  formData: FormData,
) {
  const supabase = await createClient();
  const file = formData.get("image");
  if (
    !(file instanceof File) ||
    !file.size ||
    !file.type.startsWith("image/") ||
    file.size > 2 * 1024 * 1024
  )
    return;
  const path = `org-${orgId}/image.jpg`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, {
    upsert: true,
    contentType: file.type,
    cacheControl: "3600",
  });
  if (error) throw new Error(`Could not upload image: ${error.message}`);
  const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
  await supabase
    .from("organizations")
    .update({ avatar_url: `${pub.publicUrl}?v=${Date.now()}` })
    .eq("id", orgId);
  revalidatePath("/", "layout");
  revalidatePath(`/org/${slug}`);
}

export async function removeOrgImage(orgId: string, slug: string) {
  const supabase = await createClient();
  await supabase.storage.from("avatars").remove([`org-${orgId}/image.jpg`]);
  await supabase
    .from("organizations")
    .update({ avatar_url: null })
    .eq("id", orgId);
  revalidatePath("/", "layout");
  revalidatePath(`/org/${slug}`);
}

export type OrgEditState = { error?: string } | null;

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;
const RESERVED = new Set(["new", "join", "settings", "admin"]);

/** Edit name, address and description. A changed address leaves the old one forwarding here. */
export async function updateOrg(
  orgId: string,
  oldSlug: string,
  _prev: OrgEditState,
  formData: FormData,
): Promise<OrgEditState> {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "")
    .trim()
    .slice(0, 60);
  const slug = String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const description =
    String(formData.get("description") ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200) || null;
  if (!name) return { error: "name" };
  if (!SLUG_RE.test(slug) || RESERVED.has(slug)) return { error: "slugFormat" };

  if (slug !== oldSlug) {
    const [{ data: taken }, { data: alias }] = await Promise.all([
      supabase
        .from("organizations")
        .select("id")
        .eq("slug", slug)
        .maybeSingle(),
      supabase
        .from("org_slug_aliases")
        .select("org_id")
        .eq("slug", slug)
        .maybeSingle(),
    ]);
    if ((taken && taken.id !== orgId) || (alias && alias.org_id !== orgId))
      return { error: "slugTaken" };
  }

  const { error } = await supabase
    .from("organizations")
    .update({ name, slug, description })
    .eq("id", orgId);
  if (error) return { error: error.code === "23505" ? "slugTaken" : "generic" };

  if (slug !== oldSlug) {
    await supabase.from("org_slug_aliases").delete().eq("slug", slug);
    await supabase
      .from("org_slug_aliases")
      .upsert({ slug: oldSlug, org_id: orgId });
    const jar = await cookies();
    if (jar.get(ORG_COOKIE)?.value === oldSlug)
      jar.set(ORG_COOKIE, slug, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
  }
  revalidatePath("/", "layout");
  redirect(`/org/${slug}`);
}
