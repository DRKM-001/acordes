-- Each musician's own key and capo for a song. Private to the user.
create table if not exists public.song_prefs (
  user_id    uuid not null references auth.users(id) on delete cascade,
  song_id    uuid not null references public.songs(id) on delete cascade,
  key        text,
  capo       smallint check (capo between 0 and 11),
  updated_at timestamptz not null default now(),
  primary key (user_id, song_id)
);
alter table public.song_prefs enable row level security;
drop policy if exists "song_prefs: own" on public.song_prefs;
create policy "song_prefs: own" on public.song_prefs
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.song_prefs to authenticated;
