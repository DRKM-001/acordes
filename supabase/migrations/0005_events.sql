-- Set lists are private by default (org members only); Share turns on link access.
alter table public.setlists alter column is_public set default false;
update public.setlists set is_public = false;

-- ---------- events ----------
-- An event belongs to an org. Its program is an ordered mix of set lists and single songs.
create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 120),
  starts_at  timestamptz,
  place      text,
  notes      text,
  is_public  boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists events_org_idx on public.events(org_id, starts_at);

create table if not exists public.event_items (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events(id) on delete cascade,
  position     int not null default 0,
  setlist_id   uuid references public.setlists(id) on delete cascade,
  song_id      uuid references public.songs(id) on delete cascade,
  key_override text,
  check ((setlist_id is null) <> (song_id is null))
);
create index if not exists event_items_event_idx on public.event_items(event_id, position);

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;
alter table public.event_items enable row level security;

drop policy if exists "events: read" on public.events;
create policy "events: read" on public.events
  for select using (is_public or public.is_org_member(org_id));

drop policy if exists "events: member insert" on public.events;
create policy "events: member insert" on public.events
  for insert with check (public.is_org_member(org_id) and created_by = auth.uid());

drop policy if exists "events: member update" on public.events;
create policy "events: member update" on public.events
  for update using (public.is_org_member(org_id));

drop policy if exists "events: delete" on public.events;
create policy "events: delete" on public.events
  for delete using (created_by = auth.uid() or public.is_org_admin(org_id));

drop policy if exists "event_items: read" on public.event_items;
create policy "event_items: read" on public.event_items
  for select using (
    exists (select 1 from public.events e where e.id = event_id and (e.is_public or public.is_org_member(e.org_id)))
  );

drop policy if exists "event_items: member write" on public.event_items;
create policy "event_items: member write" on public.event_items
  for all using (
    exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  ) with check (
    exists (select 1 from public.events e where e.id = event_id and public.is_org_member(e.org_id))
  );

-- A set list inside a public event must be readable by guests too.
drop policy if exists "setlists: read" on public.setlists;
create policy "setlists: read" on public.setlists
  for select using (
    is_public
    or public.is_org_member(org_id)
    or exists (select 1 from public.event_items i join public.events e on e.id = i.event_id
               where i.setlist_id = setlists.id and e.is_public)
  );

drop policy if exists "setlist_songs: read" on public.setlist_songs;
create policy "setlist_songs: read" on public.setlist_songs
  for select using (
    exists (select 1 from public.setlists s where s.id = setlist_id and (
      s.is_public
      or public.is_org_member(s.org_id)
      or exists (select 1 from public.event_items i join public.events e on e.id = i.event_id
                 where i.setlist_id = s.id and e.is_public)
    ))
  );

grant select on public.events, public.event_items to anon, authenticated;
grant insert, update, delete on public.events, public.event_items to authenticated;
