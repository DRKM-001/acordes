import { notFound, redirect } from "next/navigation";
import { getTz } from "@/lib/tz-server";
import { partsInTz } from "@/lib/tz";
import Link from "next/link";
import {
  Link2,
  User,
  ChevronRight,
  Plus,
  ListMusic,
  Clock3,
  UserPlus,
} from "lucide-react";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CopyButton } from "@/components/copy-button";
import { MemberMenu } from "@/components/member-menu";
import { Sheet } from "@/components/add-member-sheet";
import { CopyIconButton } from "@/components/copy-icon-button";
import { formatWhen } from "@/lib/events";
import { isoHoursAgo, timeAgo } from "@/lib/time";
import { OrgAvatarPicker } from "@/components/org-avatar-picker";
import { Badge } from "@/components/ui/badge";
import { OrgMenu } from "@/components/org-menu";
import { ArtistSongs } from "@/components/artist-songs";
import { SetlistCardMenu } from "@/components/setlist-card-menu";
import { moveSetlistTo, deleteSetlistHere } from "@/app/(app)/setlists/actions";
import { createClient } from "@/lib/supabase/server";
import { getMyOrgs, isAdmin } from "@/lib/org/server";
import {
  createInvite,
  deleteOrg,
  leaveOrg,
  removeMember,
  updateOrg,
  setOrgImage,
  removeOrgImage,
  inviteByEmail,
  revokeInvite,
  setMemberRole,
} from "@/lib/org/actions";
import { getT } from "@/lib/i18n/server";
import { initials } from "@/lib/viewer";
import type { OrgInvite, OrgRole } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/org/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("organizations")
    .select("id, name, description")
    .eq("slug", slug)
    .maybeSingle<{ id: string; name: string; description: string | null }>();
  if (!o) return { title: "Organization" };
  const { data: count } = await supabase.rpc("org_member_count", {
    p_org: o.id,
  });
  const description =
    o.description ??
    `${o.name} en acordes · ${count ?? 0} ${count === 1 ? "miembro" : "miembros"}. Acordes, listas y eventos del grupo.`;
  return {
    title: o.name,
    description,
    openGraph: {
      title: `${o.name} · acordes`,
      description,
      url: `/org/${slug}`,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: `${o.name} · acordes`,
      description,
    },
  };
}

type MemberRow = {
  user_id: string;
  role: OrgRole;
  created_at: string;
  profiles: {
    display_name: string | null;
    avatar_url: string | null;
    bio?: string | null;
  } | null;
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
  if (!org) {
    const supabase = await createClient();
    const { data: exists } = await supabase
      .from("organizations")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!exists) {
      const { data: alias } = await supabase
        .from("org_slug_aliases")
        .select("organizations(slug)")
        .eq("slug", slug)
        .maybeSingle<{ organizations: { slug: string } | null }>();
      if (alias?.organizations?.slug)
        redirect(`/org/${alias.organizations.slug}`);
    }
    return <PublicOrg slug={slug} />;
  }
  const admin = isAdmin(org.role);
  const { data: orgInfo } = await (
    await createClient()
  )
    .from("organizations")
    .select("description")
    .eq("id", org.id)
    .maybeSingle<{ description: string | null }>();
  const { t, locale } = await getT();
  const tz = await getTz();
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
          .is("email", null)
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
        .select("id, display_name, avatar_url, bio")
        .in("id", ids)
        .returns<
          {
            id: string;
            display_name: string | null;
            avatar_url: string | null;
            bio: string | null;
          }[]
        >()
    : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));
  const members: MemberRow[] = (rawMembers ?? []).map((m) => ({
    ...m,
    profiles: byId.get(m.user_id) ?? null,
  }));
  const owners = members.filter((m) => m.role === "owner").length;

  const [{ data: rawEvents }, { data: rawSetlists }] = await Promise.all([
    supabase
      .from("events")
      .select("id, name, starts_at, place")
      .eq("org_id", org.id)
      .gte("starts_at", isoHoursAgo(6))
      .order("starts_at")
      .limit(5)
      .returns<
        {
          id: string;
          name: string;
          starts_at: string | null;
          place: string | null;
        }[]
      >(),
    supabase
      .from("setlists")
      .select(
        "id, name, updated_at, created_by, setlist_songs(position, key_override, songs(title, key))",
      )
      .eq("org_id", org.id)
      .order("updated_at", { ascending: false })
      .limit(8)
      .returns<
        {
          id: string;
          name: string;
          updated_at: string;
          created_by: string | null;
          setlist_songs: {
            position: number;
            key_override: string | null;
            songs: { title: string; key: string | null } | null;
          }[];
        }[]
      >(),
  ]);
  const events = rawEvents ?? [];
  const setlists = rawSetlists ?? [];
  const roleLabels: Record<OrgRole, string> = {
    owner: t("orgPage.role.owner"),
    admin: t("orgPage.role.admin"),
    member: t("orgPage.role.member"),
  };
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://acordes.io";

  const canAdd = admin && !org.is_personal;
  const inviteForms = canAdd ? (
    <>
      {emailEnabled && (
        <form
          action={inviteByEmail.bind(null, org.id, org.slug, org.name)}
          className="space-y-2"
        >
          <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            {t("orgPage.byEmail")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="email"
              name="email"
              required
              placeholder={t("orgPage.emailPlaceholder")}
              className="h-9 min-w-0 flex-1 rounded-md border bg-background px-2 font-mono text-xs"
            />
            <select
              name="role"
              className="h-9 rounded-md border bg-background px-2 font-mono text-xs"
            >
              <option value="member">{t("orgPage.asMember")}</option>
              <option value="admin">{t("orgPage.asAdmin")}</option>
            </select>
            <Button type="submit" size="sm">
              {t("orgPage.sendInvite")}
            </Button>
          </div>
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
        </form>
      )}
      <div className="space-y-2">
        <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
          {t("orgPage.invites")}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("orgPage.invitesHint")}
        </p>
        {(invites ?? []).length > 0 && (
          <ul className="divide-y rounded-lg border font-mono text-xs">
            {(invites ?? []).map((inv) => {
              const url = `${site}/join/${inv.token}`;
              return (
                <li
                  key={inv.token}
                  className="flex items-center gap-2 px-3 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-foreground/80">
                      {url}
                    </span>
                    <span className="text-muted-foreground">
                      {inv.role === "admin"
                        ? t("orgPage.asAdmin")
                        : t("orgPage.asMember")}{" "}
                      · {inv.uses} {t("orgPage.uses")} · {t("orgPage.expires")}{" "}
                      {inv.expires_at.slice(0, 10)}
                    </span>
                  </span>
                  <CopyButton
                    text={url}
                    label={t("orgPage.copy")}
                    copied={t("orgPage.copied")}
                  />
                  <form action={revokeInvite.bind(null, inv.token, org.slug)}>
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
        <form
          action={createInvite.bind(null, org.id, org.slug)}
          className="flex items-center gap-2"
        >
          <select
            name="role"
            className="h-9 rounded-md border bg-background px-2 font-mono text-xs"
          >
            <option value="member">{t("orgPage.asMember")}</option>
            <option value="admin">{t("orgPage.asAdmin")}</option>
          </select>
          <Button type="submit" size="sm" variant="outline">
            <Link2 className="size-4" /> {t("orgPage.newInvite")}
          </Button>
        </form>
      </div>
    </>
  ) : null;

  return (
    <Container className="max-w-4xl">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-start gap-4">
          {org.is_personal ? (
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border bg-muted/40">
              <User className="size-6 text-muted-foreground" />
            </div>
          ) : (
            <OrgAvatarPicker
              name={org.name}
              initials={initials(org.name)}
              url={org.avatar_url ?? null}
              editable={admin}
              upload={setOrgImage.bind(null, org.id, org.slug)}
              remove={removeOrgImage.bind(null, org.id, org.slug)}
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              {org.kind === "artist" ? t("artist.kicker") : t("orgPage.kicker")}
            </p>
            <h1 className="truncate text-2xl font-semibold tracking-tight">
              {org.name}
            </h1>
            {orgInfo?.description && (
              <p className="mt-1 text-sm text-muted-foreground">
                {orgInfo.description}
              </p>
            )}
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                acordes.io/org/{org.slug}
                <CopyIconButton
                  text={`${site}/org/${org.slug}`}
                  label={t("orgPage.copyLink")}
                />
              </span>
              <span>·</span>
              <span>
                {members.length}{" "}
                {members.length === 1
                  ? t("orgPage.memberOne")
                  : t("orgPage.memberMany")}
              </span>
              <span>·</span>
              <Badge variant="secondary" className="font-mono text-[10px]">
                {roleLabels[org.role]}
              </Badge>
            </p>
          </div>
          {!org.is_personal && (
            <OrgMenu
              canLeave={!(org.role === "owner" && owners <= 1)}
              canDelete={org.role === "owner"}
              edit={
                admin
                  ? {
                      org: {
                        name: org.name,
                        slug: org.slug,
                        description: orgInfo?.description ?? null,
                      },
                      action: updateOrg.bind(null, org.id, org.slug),
                    }
                  : undefined
              }
              leave={leaveOrg.bind(null, org.id)}
              remove={deleteOrg.bind(null, org.id)}
            />
          )}
        </div>

        {org.is_personal && (
          <p className="rounded-lg border border-dashed p-4 font-mono text-xs text-muted-foreground">
            {t("orgPage.personalNote")}
          </p>
        )}

        {/* Members: avatar stack opens the list; + Add member opens invites */}
        <div className="flex items-center gap-3">
          <Sheet
            title={`${t("orgPage.members")} · ${members.length}`}
            defaultOpen={inviteStatus !== null}
            triggerVariant="ghost"
            triggerClassName="-ml-2 h-auto gap-3 px-2 py-1"
            trigger={
              <>
                <span className="flex -space-x-2">
                  {members.slice(0, 6).map((m) => {
                    const name = m.profiles?.display_name || "—";
                    return (
                      <Avatar
                        key={m.user_id}
                        className="size-8 ring-2 ring-background"
                      >
                        {m.profiles?.avatar_url && (
                          <AvatarImage src={m.profiles.avatar_url} alt={name} />
                        )}
                        <AvatarFallback className="text-[10px]">
                          {initials(name)}
                        </AvatarFallback>
                      </Avatar>
                    );
                  })}
                  {members.length > 6 && (
                    <span className="flex size-8 items-center justify-center rounded-full border bg-muted font-mono text-[10px] ring-2 ring-background">
                      +{members.length - 6}
                    </span>
                  )}
                </span>
                <span className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  {t("orgPage.members")} · {members.length}
                </span>
                <ChevronRight className="size-3.5 text-muted-foreground" />
              </>
            }
          >
            <ul className="divide-y rounded-lg border">
              {members.map((m) => {
                const name = m.profiles?.display_name || "—";
                const isSelf = m.user_id === user?.id;
                const lastOwner = m.role === "owner" && owners <= 1;
                const canChangeRole =
                  admin &&
                  !org.is_personal &&
                  !lastOwner &&
                  !(org.role !== "owner" && m.role === "owner");
                const canRemove = admin && !isSelf && m.role !== "owner";
                return (
                  <li
                    key={m.user_id}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <Avatar className="size-9">
                      {m.profiles?.avatar_url && (
                        <AvatarImage src={m.profiles.avatar_url} alt={name} />
                      )}
                      <AvatarFallback className="text-xs">
                        {initials(name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {name}
                        {isSelf && (
                          <span className="font-normal text-muted-foreground">
                            {" "}
                            · {t("manager.you")}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {m.profiles?.bio || (
                          <span className="font-mono text-[11px]">
                            {t("orgPage.since")} {m.created_at.slice(0, 10)}
                          </span>
                        )}
                      </span>
                    </span>
                    <Badge
                      variant={
                        m.role === "owner"
                          ? "default"
                          : m.role === "admin"
                            ? "secondary"
                            : "outline"
                      }
                      className="font-mono text-[10px]"
                    >
                      {roleLabels[m.role]}
                    </Badge>
                    <MemberMenu
                      name={name}
                      role={m.role}
                      canChangeRole={canChangeRole}
                      canMakeOwner={org.role === "owner"}
                      canRemove={canRemove}
                      labels={roleLabels}
                      setRole={setMemberRole.bind(
                        null,
                        org.id,
                        org.slug,
                        m.user_id,
                      )}
                      remove={removeMember.bind(
                        null,
                        org.id,
                        org.slug,
                        m.user_id,
                      )}
                    />
                  </li>
                );
              })}
            </ul>
            {canAdd && (
              <div className="mt-6 space-y-5 border-t pt-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <UserPlus className="size-4" /> {t("orgPage.addMember")}
                </h3>
                {inviteForms}
              </div>
            )}
          </Sheet>
        </div>

        {/* Artist profiles: songs first */}
        {org.kind === "artist" && <ArtistSongs orgId={org.id} canAdd />}

        {/* Events */}
        {!org.is_personal && org.kind !== "artist" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                {t("orgPage.upcoming")}
              </h2>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="xs"
                  nativeButton={false}
                  render={<Link href="/events/new" />}
                >
                  <Plus className="size-3.5" /> {t("orgPage.newEvent")}
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-muted-foreground"
                  nativeButton={false}
                  render={<Link href="/events" />}
                >
                  {t("orgPage.seeAll")}
                </Button>
              </div>
            </div>
            {events.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center font-mono text-xs text-muted-foreground">
                {t("orgPage.noEvents")}
              </p>
            ) : (
              <ul className="divide-y rounded-lg border">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/events/${e.id}`}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/40"
                    >
                      <span className="flex w-11 shrink-0 flex-col items-center rounded-md border py-1 leading-none">
                        <span className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                          {e.starts_at
                            ? new Intl.DateTimeFormat(
                                locale === "es" ? "es-MX" : "en-US",
                                { month: "short", timeZone: tz },
                              ).format(new Date(e.starts_at))
                            : "—"}
                        </span>
                        <span className="text-base font-semibold">
                          {e.starts_at ? partsInTz(e.starts_at, tz).day : ""}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {e.name}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-muted-foreground">
                          {[formatWhen(e.starts_at, locale, tz), e.place]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Set lists */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
              {t("setlists.title")} · {setlists.length}
            </h2>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="xs"
                nativeButton={false}
                render={<Link href="/setlists/new" />}
              >
                <Plus className="size-3.5" /> {t("orgPage.newSetlist")}
              </Button>
              <Button
                variant="ghost"
                size="xs"
                className="text-muted-foreground"
                nativeButton={false}
                render={<Link href="/setlists" />}
              >
                {t("orgPage.seeAll")}
              </Button>
            </div>
          </div>
          {setlists.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center font-mono text-xs text-muted-foreground">
              {t("setlists.none")}
            </p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {setlists.map((sl) => {
                const songs = [...(sl.setlist_songs ?? [])]
                  .filter((x) => x.songs)
                  .sort((a, b) => a.position - b.position);
                return (
                  <li key={sl.id} className="relative">
                    <div className="absolute top-3 right-3 z-10">
                      <SetlistCardMenu
                        id={sl.id}
                        name={sl.name}
                        canPlay={songs.length > 0}
                        moveTargets={orgs
                          .filter((o) => o.id !== org.id)
                          .map((o) => ({ id: o.id, name: o.name }))}
                        canDelete={admin || sl.created_by === user?.id}
                        move={moveSetlistTo.bind(null, sl.id)}
                        remove={deleteSetlistHere.bind(null, sl.id)}
                      />
                    </div>
                    <Link
                      href={`/setlists/${sl.id}`}
                      className="flex h-full flex-col gap-2 rounded-lg border bg-card p-4 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                    >
                      <span className="truncate pr-8 font-semibold tracking-tight">
                        {sl.name}
                      </span>
                      {songs.length > 0 && (
                        <ol className="space-y-0.5 font-mono text-[11.5px] leading-5">
                          {songs.slice(0, 4).map((x, i) => (
                            <li key={i} className="flex items-baseline gap-2">
                              <span className="w-4 shrink-0 text-right text-muted-foreground/50 tabular-nums">
                                {i + 1}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-foreground/80">
                                {x.songs!.title}
                              </span>
                              <span className="shrink-0 font-bold text-chord">
                                {x.key_override ?? x.songs!.key ?? ""}
                              </span>
                            </li>
                          ))}
                          {songs.length > 4 && (
                            <li className="pl-6 text-muted-foreground/60">
                              +{songs.length - 4}
                            </li>
                          )}
                        </ol>
                      )}
                      <span className="mt-auto flex items-center gap-3 font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <ListMusic className="size-3.5" /> {songs.length}{" "}
                          {songs.length === 1
                            ? t("col.song")
                            : t("col.songs").toLowerCase()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3.5" /> {t("setlists.edited")}{" "}
                          {timeAgo(sl.updated_at, locale)}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Container>
  );
}

/** What non-members (and link previews) see: who the group is, and how to get in. */
async function PublicOrg({ slug }: { slug: string }) {
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("organizations")
    .select("id, name, avatar_url, is_personal, description, kind")
    .eq("slug", slug)
    .maybeSingle<{
      id: string;
      name: string;
      avatar_url: string | null;
      is_personal: boolean;
      description: string | null;
      kind: "group" | "artist";
    }>();
  if (!o || o.is_personal) notFound();
  const [
    { data: count },
    { t },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase.rpc("org_member_count", { p_org: o.id }),
    getT(),
    supabase.auth.getUser(),
  ]);
  const n = (count as number | null) ?? 0;
  if (o.kind === "artist")
    return (
      <Container className="max-w-2xl">
        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-muted/40 text-2xl font-semibold">
              {o.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={o.avatar_url}
                  alt={o.name}
                  className="size-full object-cover"
                />
              ) : (
                initials(o.name)
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                {t("artist.kicker")}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight">
                {o.name}
              </h1>
              {o.description && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {o.description}
                </p>
              )}
            </div>
          </div>
          <ArtistSongs orgId={o.id} canAdd={false} />
          <p className="font-mono text-[11px] text-muted-foreground">
            {t("artist.publicNote")}
          </p>
        </div>
      </Container>
    );
  return (
    <Container className="max-w-md">
      <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border p-8 text-center">
        <span className="flex size-20 items-center justify-center overflow-hidden rounded-2xl border bg-muted/40 text-2xl font-semibold">
          {o.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={o.avatar_url}
              alt={o.name}
              className="size-full object-cover"
            />
          ) : (
            initials(o.name)
          )}
        </span>
        <div className="space-y-1">
          <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
            {t("orgPage.kicker")}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">{o.name}</h1>
          <p className="font-mono text-xs text-muted-foreground">
            {n} {n === 1 ? t("orgPage.memberOne") : t("orgPage.memberMany")}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("orgPage.publicNote")}
        </p>
        {!user && (
          <Button
            nativeButton={false}
            render={<Link href={`/login?next=/org/${slug}`} />}
          >
            {t("nav.signIn")}
          </Button>
        )}
      </div>
    </Container>
  );
}
