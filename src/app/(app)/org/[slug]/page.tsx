import { notFound } from "next/navigation";
import { Building2 } from "lucide-react";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { CopyButton } from "@/components/copy-button";
import { RoleSelect } from "@/components/role-select";
import { InlineRename } from "@/components/inline-rename";
import { OrgMenu } from "@/components/org-menu";
import { createClient } from "@/lib/supabase/server";
import { getMyOrgs, isAdmin } from "@/lib/org/server";
import {
  createInvite,
  deleteOrg,
  leaveOrg,
  removeMember,
  renameOrg,
  inviteByEmail,
  revokeInvite,
  setMemberRole,
} from "@/lib/org/actions";
import { getT } from "@/lib/i18n/server";
import { initials } from "@/lib/viewer";
import type { OrgInvite, OrgRole } from "@/lib/types";

export const metadata = { title: "Organization" };

type MemberRow = {
  user_id: string;
  role: OrgRole;
  created_at: string;
  profiles: { display_name: string | null; avatar_url: string | null } | null;
};

export default async function OrgPage({
  params,
  searchParams,
}: PageProps<"/org/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const inviteStatus = typeof sp.invite === "string" ? sp.invite : null;
  const inviteTo = typeof sp.to === "string" ? sp.to : "";
  const inviteMsg = typeof sp.m === "string" ? sp.m : "";
  const orgs = await getMyOrgs();
  const org = orgs.find((o) => o.slug === slug);
  if (!org) notFound();
  const admin = isAdmin(org.role);
  const { t } = await getT();
  const emailEnabled = !!process.env.RESEND_API_KEY;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: rawMembers }, { data: invites }] = await Promise.all([
    supabase
      .from("org_members")
      .select("user_id, role, created_at")
      .eq("org_id", org.id)
      .order("created_at")
      .returns<Omit<MemberRow, "profiles">[]>(),
    admin
      ? supabase
          .from("org_invites")
          .select("*")
          .eq("org_id", org.id)
          .eq("revoked", false)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
          .returns<OrgInvite[]>()
      : Promise.resolve({ data: [] as OrgInvite[] }),
  ]);
  // org_members references auth.users, so profiles can't be embedded; fetch them separately.
  const ids = (rawMembers ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length
    ? await supabase
        .from("profiles")
        .select("id, display_name, avatar_url")
        .in("id", ids)
        .returns<
          {
            id: string;
            display_name: string | null;
            avatar_url: string | null;
          }[]
        >()
    : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  const members: MemberRow[] = (rawMembers ?? []).map((m) => ({
    ...m,
    profiles: byId.get(m.user_id) ?? null,
  }));
  const owners = members.filter((m) => m.role === "owner").length;
  const roleLabels: Record<OrgRole, string> = {
    owner: t("orgPage.role.owner"),
    admin: t("orgPage.role.admin"),
    member: t("orgPage.role.member"),
  };
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

  return (
    <Container className="max-w-3xl">
      <div className="space-y-8">
        <div className="flex items-start gap-3">
          <div className="flex size-11 items-center justify-center rounded-lg border bg-muted/40">
            <Building2 className="size-5 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            {admin && !org.is_personal ? (
              <InlineRename
                name={org.name}
                save={renameOrg.bind(null, org.id)}
                className="flex items-center text-2xl font-semibold tracking-tight"
              />
            ) : (
              <h1 className="truncate text-2xl font-semibold tracking-tight">
                {org.name}
              </h1>
            )}
            <p className="font-mono text-xs text-muted-foreground">
              acordes.io/org/{org.slug} · {roleLabels[org.role]}
            </p>
          </div>
          {!org.is_personal && (
            <div className="ml-auto">
              <OrgMenu
                canLeave={!(org.role === "owner" && owners <= 1)}
                canDelete={org.role === "owner"}
                leave={leaveOrg.bind(null, org.id)}
                remove={deleteOrg.bind(null, org.id)}
              />
            </div>
          )}
        </div>

        {org.is_personal && (
          <p className="rounded-lg border border-dashed p-4 font-mono text-xs text-muted-foreground">
            {t("orgPage.personalNote")}
          </p>
        )}

        <section className="space-y-3">
          <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            {t("orgPage.members")} · {members?.length ?? 0}
          </h2>
          <ul className="divide-y rounded-lg border font-mono text-[13px]">
            {(members ?? []).map((m) => {
              const name = m.profiles?.display_name || "—";
              const isSelf = m.user_id === user?.id;
              const lastOwner = m.role === "owner" && owners <= 1;
              return (
                <li
                  key={m.user_id}
                  className="flex items-center gap-3 px-3 py-2"
                >
                  <Avatar className="size-7">
                    {m.profiles?.avatar_url && (
                      <AvatarImage src={m.profiles.avatar_url} alt={name} />
                    )}
                    <AvatarFallback className="text-[10px]">
                      {initials(name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1 truncate">
                    {name}
                    {isSelf && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {t("manager.you")}
                      </span>
                    )}
                  </span>
                  {admin && !org.is_personal ? (
                    <RoleSelect
                      value={m.role}
                      disabled={
                        lastOwner ||
                        (org.role !== "owner" && m.role === "owner")
                      }
                      labels={roleLabels}
                      onChange={setMemberRole.bind(
                        null,
                        org.id,
                        org.slug,
                        m.user_id,
                      )}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {roleLabels[m.role]}
                    </span>
                  )}
                  {admin && !isSelf && m.role !== "owner" && (
                    <form
                      action={removeMember.bind(
                        null,
                        org.id,
                        org.slug,
                        m.user_id,
                      )}
                    >
                      <ConfirmSubmit
                        variant="ghost"
                        size="xs"
                        className="text-muted-foreground"
                        message={`${t("orgPage.remove")} ${name}?`}
                      >
                        {t("orgPage.remove")}
                      </ConfirmSubmit>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {admin && !org.is_personal && (
          <section className="space-y-3">
            <div>
              <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                {t("orgPage.invites")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("orgPage.invitesHint")}
              </p>
            </div>
            {(invites ?? []).length > 0 && (
              <ul className="divide-y rounded-lg border font-mono text-xs">
                {(invites ?? []).map((inv) => {
                  const url = `${site}/join/${inv.token}`;
                  return (
                    <li
                      key={inv.token}
                      className="flex flex-wrap items-center gap-2 px-3 py-2"
                    >
                      <span className="min-w-0 flex-1 truncate text-foreground/80">
                        {url}
                      </span>
                      <span className="text-muted-foreground">
                        {inv.role === "admin"
                          ? t("orgPage.asAdmin")
                          : t("orgPage.asMember")}{" "}
                        · {inv.uses} {t("orgPage.uses")} ·{" "}
                        {t("orgPage.expires")} {inv.expires_at.slice(0, 10)}
                      </span>
                      <CopyButton
                        text={url}
                        label={t("orgPage.copy")}
                        copied={t("orgPage.copied")}
                      />
                      <form
                        action={revokeInvite.bind(null, inv.token, org.slug)}
                      >
                        <Button
                          type="submit"
                          variant="ghost"
                          size="xs"
                          className="text-muted-foreground"
                        >
                          {t("orgPage.revoke")}
                        </Button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
            {emailEnabled && (
              <form
                action={inviteByEmail.bind(null, org.id, org.slug, org.name)}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="email"
                  name="email"
                  required
                  placeholder={t("orgPage.emailPlaceholder")}
                  className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-xs"
                />
                <select
                  name="role"
                  className="h-8 rounded-md border bg-background px-2 font-mono text-xs"
                >
                  <option value="member">{t("orgPage.asMember")}</option>
                  <option value="admin">{t("orgPage.asAdmin")}</option>
                </select>
                <Button type="submit" size="sm">
                  {t("orgPage.sendInvite")}
                </Button>
              </form>
            )}
            {inviteStatus === "sent" && (
              <p className="font-mono text-xs text-muted-foreground">
                {t("orgPage.inviteSent")} {inviteTo}
              </p>
            )}
            {inviteStatus === "invalid" && (
              <p className="font-mono text-xs text-destructive">
                {t("orgPage.inviteInvalid")}
              </p>
            )}
            {inviteStatus === "error" && (
              <p className="font-mono text-xs text-destructive">
                {t("orgPage.inviteError")} {inviteMsg}
              </p>
            )}
            <form
              action={createInvite.bind(null, org.id, org.slug)}
              className="flex items-center gap-2"
            >
              <select
                name="role"
                className="h-8 rounded-md border bg-background px-2 font-mono text-xs"
              >
                <option value="member">{t("orgPage.asMember")}</option>
                <option value="admin">{t("orgPage.asAdmin")}</option>
              </select>
              <Button type="submit" size="sm" variant="outline">
                {t("orgPage.newInvite")}
              </Button>
            </form>
          </section>
        )}
      </div>
    </Container>
  );
}
