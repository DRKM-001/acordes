-- Org description, and old addresses that keep working after the slug changes.
alter table public.organizations
  add column if not exists description text check (char_length(description) <= 200);

create table if not exists public.org_slug_aliases (
  slug   text primary key,
  org_id uuid not null references public.organizations(id) on delete cascade
);
alter table public.org_slug_aliases enable row level security;
drop policy if exists "org_slug_aliases: read" on public.org_slug_aliases;
create policy "org_slug_aliases: read" on public.org_slug_aliases for select using (true);
drop policy if exists "org_slug_aliases: admin write" on public.org_slug_aliases;
create policy "org_slug_aliases: admin write" on public.org_slug_aliases
  for all using (public.is_org_admin(org_id)) with check (public.is_org_admin(org_id));
grant select on public.org_slug_aliases to anon, authenticated;
grant insert, update, delete on public.org_slug_aliases to authenticated;
