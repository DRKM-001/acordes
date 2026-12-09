-- Personal library: songs a user saved from the community.
-- A user's library = songs they created + songs saved here + songs of their groups/artists
-- (the last two are computed, not stored).
create table if not exists public.song_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  song_id uuid not null references public.songs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, song_id)
);
create index if not exists song_saves_song_idx on public.song_saves (song_id);

alter table public.song_saves enable row level security;

drop policy if exists "song_saves: own read" on public.song_saves;
create policy "song_saves: own read" on public.song_saves
  for select using (user_id = auth.uid());
drop policy if exists "song_saves: own insert" on public.song_saves;
create policy "song_saves: own insert" on public.song_saves
  for insert with check (user_id = auth.uid());
drop policy if exists "song_saves: own delete" on public.song_saves;
create policy "song_saves: own delete" on public.song_saves
  for delete using (user_id = auth.uid());

-- Nobody loses songs: everyone already on acordes keeps today's whole catalog in their library
-- (public songs + their own). Ownership doesn't change — only the creator (or the song's
-- group/artist) can edit; a save is a bookmark.
insert into public.song_saves (user_id, song_id)
select p.id, s.id
from public.profiles p
join public.songs s on s.is_public or s.created_by = p.id
on conflict do nothing;

-- Songs people already put in their set lists count as theirs too.
insert into public.song_saves (user_id, song_id)
select distinct s.created_by, ss.song_id
from public.setlist_songs ss
join public.setlists s on s.id = ss.setlist_id
where s.created_by is not null
on conflict do nothing;

-- How many people keep each song (shown as "guardada por N"); counts only, no names.
create or replace function public.song_save_counts(p_ids uuid[])
returns table (song_id uuid, saves bigint)
language sql stable security definer set search_path = public as $$
  select song_id, count(*) from public.song_saves
  where song_id = any(p_ids) group by song_id
$$;
grant execute on function public.song_save_counts(uuid[]) to anon, authenticated;
