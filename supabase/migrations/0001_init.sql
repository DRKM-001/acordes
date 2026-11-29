-- Acordes — initial schema
-- Public read for everyone; writes require a signed-in user who owns the row.

create extension if not exists "pgcrypto";

-- ---------- songs ----------
create table if not exists public.songs (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  artist      text,
  key         text,                 -- e.g. "G", "Bm"
  capo        smallint default 0,
  tempo       smallint,             -- bpm
  tags        text[] default '{}',
  content     text not null default '',  -- ChordPro-style: "[G]Amazing [C]grace"
  is_public   boolean not null default true,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists songs_title_idx on public.songs using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(artist,'')));
create index if not exists songs_created_by_idx on public.songs (created_by);

-- ---------- setlists ----------
create table if not exists public.setlists (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  event_date  date,
  notes       text,
  is_public   boolean not null default true,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.setlist_songs (
  setlist_id   uuid not null references public.setlists(id) on delete cascade,
  song_id      uuid not null references public.songs(id) on delete cascade,
  position     int not null default 0,
  key_override text,
  primary key (setlist_id, song_id)
);

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists songs_set_updated_at on public.songs;
create trigger songs_set_updated_at before update on public.songs
  for each row execute function public.set_updated_at();

drop trigger if exists setlists_set_updated_at on public.setlists;
create trigger setlists_set_updated_at before update on public.setlists
  for each row execute function public.set_updated_at();

-- ---------- RLS ----------
alter table public.songs enable row level security;
alter table public.setlists enable row level security;
alter table public.setlist_songs enable row level security;

-- songs: anyone can read public songs; owners can read their own private ones
drop policy if exists "songs: public read" on public.songs;
create policy "songs: public read" on public.songs
  for select using (is_public or auth.uid() = created_by);

drop policy if exists "songs: owner insert" on public.songs;
create policy "songs: owner insert" on public.songs
  for insert with check (auth.uid() = created_by);

drop policy if exists "songs: owner update" on public.songs;
create policy "songs: owner update" on public.songs
  for update using (auth.uid() = created_by);

drop policy if exists "songs: owner delete" on public.songs;
create policy "songs: owner delete" on public.songs
  for delete using (auth.uid() = created_by);

-- setlists
drop policy if exists "setlists: public read" on public.setlists;
create policy "setlists: public read" on public.setlists
  for select using (is_public or auth.uid() = created_by);

drop policy if exists "setlists: owner insert" on public.setlists;
create policy "setlists: owner insert" on public.setlists
  for insert with check (auth.uid() = created_by);

drop policy if exists "setlists: owner update" on public.setlists;
create policy "setlists: owner update" on public.setlists
  for update using (auth.uid() = created_by);

drop policy if exists "setlists: owner delete" on public.setlists;
create policy "setlists: owner delete" on public.setlists
  for delete using (auth.uid() = created_by);

-- setlist_songs: visible if the parent setlist is visible; writable by setlist owner
drop policy if exists "setlist_songs: read" on public.setlist_songs;
create policy "setlist_songs: read" on public.setlist_songs
  for select using (
    exists (select 1 from public.setlists s
            where s.id = setlist_id and (s.is_public or s.created_by = auth.uid()))
  );

drop policy if exists "setlist_songs: owner write" on public.setlist_songs;
create policy "setlist_songs: owner write" on public.setlist_songs
  for all using (
    exists (select 1 from public.setlists s where s.id = setlist_id and s.created_by = auth.uid())
  ) with check (
    exists (select 1 from public.setlists s where s.id = setlist_id and s.created_by = auth.uid())
  );

-- ---------- grants (RLS policies only apply once the role can see the table) ----------
grant usage on schema public to anon, authenticated;
grant select on public.songs, public.setlists, public.setlist_songs to anon, authenticated;
grant insert, update, delete on public.songs, public.setlists, public.setlist_songs to authenticated;
