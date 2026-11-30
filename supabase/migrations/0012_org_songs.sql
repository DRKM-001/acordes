-- Org songs: a song can belong to an organization. Members of that org can edit it;
-- private org songs are visible to the org, and to anyone who can see a set list/event using them.
alter table public.songs add column if not exists org_id uuid references public.organizations(id) on delete set null;
create index if not exists songs_org_idx on public.songs(org_id);

drop policy if exists "songs: public read" on public.songs;
drop policy if exists "songs: read" on public.songs;
create policy "songs: read" on public.songs
  for select using (
    is_public
    or created_by = auth.uid()
    or (org_id is not null and public.is_org_member(org_id))
    or exists (select 1 from public.setlist_songs ss where ss.song_id = songs.id)
    or exists (select 1 from public.event_items ei where ei.song_id = songs.id)
  );

drop policy if exists "songs: owner insert" on public.songs;
drop policy if exists "songs: insert" on public.songs;
create policy "songs: insert" on public.songs
  for insert with check (
    created_by = auth.uid() and (org_id is null or public.is_org_member(org_id))
  );

drop policy if exists "songs: owner update" on public.songs;
drop policy if exists "songs: update" on public.songs;
create policy "songs: update" on public.songs
  for update using (
    created_by = auth.uid() or (org_id is not null and public.is_org_member(org_id))
  ) with check (
    (org_id is null and created_by = auth.uid())
    or (org_id is not null and public.is_org_member(org_id))
  );

drop policy if exists "songs: owner delete" on public.songs;
drop policy if exists "songs: delete" on public.songs;
create policy "songs: delete" on public.songs
  for delete using (
    created_by = auth.uid() or (org_id is not null and public.is_org_admin(org_id))
  );
