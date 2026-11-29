-- Organizations (GitHub-style): set lists belong to an org; songs stay global.
-- Every user gets a personal org on sign-up. Roles: owner > admin > member.

create table if not exists public.organizations (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$'),
  name        text not null check (char_length(name) between 1 and 60),
  avatar_url  text,
  is_personal boolean not null default false,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.org_members (
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'member' check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists org_members_user_idx on public.org_members(user_id);

-- Invite links: anyone with the token joins as `role` until it expires / is revoked.
create table if not exists public.org_invites (
  token      text primary key default encode(gen_random_bytes(18), 'base64url'),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  role       text not null default 'member' check (role in ('admin','member')),
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '30 days',
  revoked    boolean not null default false,
  uses       int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists org_invites_org_idx on public.org_invites(org_id);

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

-- ---------- set lists move under an org ----------
alter table public.setlists add column if not exists org_id uuid references public.organizations(id) on delete cascade;
create index if not exists setlists_org_idx on public.setlists(org_id);

-- ---------- helpers (security definer so policies don't recurse) ----------
create or replace function public.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.org_members where org_id = p_org and user_id = auth.uid());
$$;

create or replace function public.org_role(p_org uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.org_members where org_id = p_org and user_id = auth.uid();
$$;

create or replace function public.is_org_admin(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.org_role(p_org) in ('owner','admin'), false);
$$;

-- Personal org for a user (idempotent). Slug derived from the email local part.
create or replace function public.ensure_personal_org(p_user uuid, p_hint text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_base text;
  v_slug text;
  n int := 0;
begin
  select o.id into v_id from public.organizations o
    join public.org_members m on m.org_id = o.id
   where o.is_personal and m.user_id = p_user and m.role = 'owner' limit 1;
  if v_id is not null then return v_id; end if;

  v_base := lower(regexp_replace(coalesce(p_hint, 'user'), '[^a-z0-9]+', '-', 'gi'));
  v_base := trim(both '-' from v_base);
  if char_length(v_base) < 3 then v_base := 'user-' || substr(replace(p_user::text, '-', ''), 1, 6); end if;
  v_base := substr(v_base, 1, 32);
  v_slug := v_base;
  loop
    begin
      insert into public.organizations (slug, name, is_personal, created_by)
      values (v_slug, coalesce(nullif(p_hint, ''), 'Personal'), true, p_user)
      returning id into v_id;
      exit;
    exception when unique_violation then
      n := n + 1;
      v_slug := v_base || '-' || n;
    end;
  end loop;
  insert into public.org_members (org_id, user_id, role) values (v_id, p_user, 'owner')
  on conflict do nothing;
  return v_id;
end $$;

-- Create an org as the current user (owner). Exposed as RPC.
create or replace function public.create_org(p_slug text, p_name text) returns public.organizations
language plpgsql security definer set search_path = public as $$
declare
  v_row public.organizations;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.organizations (slug, name, created_by) values (p_slug, p_name, auth.uid()) returning * into v_row;
  insert into public.org_members (org_id, user_id, role) values (v_row.id, auth.uid(), 'owner');
  return v_row;
end $$;

-- Redeem an invite link as the current user. Returns the org slug.
create or replace function public.join_org(p_token text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_inv public.org_invites;
  v_slug text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into v_inv from public.org_invites where token = p_token;
  if v_inv.token is null or v_inv.revoked or v_inv.expires_at < now() then
    raise exception 'invalid or expired invite';
  end if;
  insert into public.org_members (org_id, user_id, role) values (v_inv.org_id, auth.uid(), v_inv.role)
  on conflict (org_id, user_id) do nothing;
  update public.org_invites set uses = uses + 1 where token = p_token;
  select slug into v_slug from public.organizations where id = v_inv.org_id;
  return v_slug;
end $$;

-- Hook into sign-up: personal org alongside the profile.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  perform public.ensure_personal_org(new.id, split_part(new.email, '@', 1));
  return new;
end $$;

-- ---------- backfill: personal org for every existing user; their set lists move there ----------
do $$
declare r record; v_org uuid;
begin
  for r in select id, email from auth.users loop
    v_org := public.ensure_personal_org(r.id, split_part(r.email, '@', 1));
    update public.setlists set org_id = v_org where created_by = r.id and org_id is null;
  end loop;
end $$;

-- ---------- RLS ----------
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.org_invites enable row level security;

-- Org name/slug are public (like GitHub orgs); membership and set lists are not.
drop policy if exists "orgs: public read" on public.organizations;
create policy "orgs: public read" on public.organizations
  for select using (true);

drop policy if exists "orgs: admin update" on public.organizations;
create policy "orgs: admin update" on public.organizations
  for update using (public.is_org_admin(id));

drop policy if exists "orgs: owner delete" on public.organizations;
create policy "orgs: owner delete" on public.organizations
  for delete using (public.org_role(id) = 'owner' and not is_personal);

drop policy if exists "members: member read" on public.org_members;
create policy "members: member read" on public.org_members
  for select using (public.is_org_member(org_id));

drop policy if exists "members: admin write" on public.org_members;
create policy "members: admin write" on public.org_members
  for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));

drop policy if exists "members: leave" on public.org_members;
create policy "members: leave" on public.org_members
  for delete using (user_id = auth.uid() and role <> 'owner');

drop policy if exists "invites: admin all" on public.org_invites;
create policy "invites: admin all" on public.org_invites
  for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));

-- set lists: members of the org see them; public ones stay visible to all (share links).
drop policy if exists "setlists: public read" on public.setlists;
create policy "setlists: read" on public.setlists
  for select using (is_public or public.is_org_member(org_id));

drop policy if exists "setlists: owner insert" on public.setlists;
create policy "setlists: member insert" on public.setlists
  for insert with check (public.is_org_member(org_id) and created_by = auth.uid());

drop policy if exists "setlists: owner update" on public.setlists;
create policy "setlists: member update" on public.setlists
  for update using (public.is_org_member(org_id));

drop policy if exists "setlists: owner delete" on public.setlists;
create policy "setlists: delete" on public.setlists
  for delete using (created_by = auth.uid() or public.is_org_admin(org_id));

drop policy if exists "setlist_songs: read" on public.setlist_songs;
create policy "setlist_songs: read" on public.setlist_songs
  for select using (
    exists (select 1 from public.setlists s where s.id = setlist_id and (s.is_public or public.is_org_member(s.org_id)))
  );

drop policy if exists "setlist_songs: owner write" on public.setlist_songs;
create policy "setlist_songs: member write" on public.setlist_songs
  for all using (
    exists (select 1 from public.setlists s where s.id = setlist_id and public.is_org_member(s.org_id))
  ) with check (
    exists (select 1 from public.setlists s where s.id = setlist_id and public.is_org_member(s.org_id))
  );

-- ---------- grants ----------
grant select on public.organizations, public.org_members, public.org_invites to authenticated;
grant insert, update, delete on public.organizations, public.org_members, public.org_invites to authenticated;
grant select on public.organizations to anon; -- needed so public set list pages can show the org name
grant execute on function public.create_org(text, text), public.join_org(text) to authenticated;
grant execute on function public.is_org_member(uuid), public.org_role(uuid), public.is_org_admin(uuid) to anon, authenticated;
