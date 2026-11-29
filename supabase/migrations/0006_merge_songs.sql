-- Merge duplicate songs into one keeper: re-point set lists and events, fill the keeper's
-- empty fields from the copies, then delete the copies. Any signed-in user may do it
-- (the library is shared), which is why this runs as security definer.
create or replace function public.merge_songs(p_keeper uuid, p_dupes uuid[]) returns int
language plpgsql security definer set search_path = public as $$
declare
  d uuid;
  k public.songs;
  s public.songs;
  n int := 0;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into k from public.songs where id = p_keeper;
  if k.id is null then raise exception 'keeper not found'; end if;

  foreach d in array p_dupes loop
    if d = p_keeper then continue; end if;
    select * into s from public.songs where id = d;
    if s.id is null then continue; end if;

    -- Fill gaps on the keeper (never overwrite what it already has).
    update public.songs set
      artist        = coalesce(nullif(artist, ''), s.artist),
      key           = coalesce(nullif(key, ''), s.key),
      capo          = case when coalesce(capo, 0) = 0 then s.capo else capo end,
      tempo         = coalesce(tempo, s.tempo),
      tags          = (select array_agg(distinct t) from unnest(coalesce(tags, '{}') || coalesce(s.tags, '{}')) t),
      scripture     = coalesce(nullif(scripture, ''), s.scripture),
      ccli          = coalesce(nullif(ccli, ''), s.ccli),
      reference_url = coalesce(nullif(reference_url, ''), s.reference_url),
      notes         = coalesce(nullif(notes, ''), s.notes),
      content       = case when length(coalesce(content, '')) < 20 then s.content else content end
    where id = p_keeper;

    -- Set lists: if the list already has the keeper, drop the duplicate row; else re-point it.
    delete from public.setlist_songs ss
      where ss.song_id = d
        and exists (select 1 from public.setlist_songs k2 where k2.setlist_id = ss.setlist_id and k2.song_id = p_keeper);
    update public.setlist_songs set song_id = p_keeper where song_id = d;

    update public.event_items set song_id = p_keeper where song_id = d;

    delete from public.songs where id = d;
    n := n + 1;
  end loop;
  return n;
end $$;

grant execute on function public.merge_songs(uuid, uuid[]) to authenticated;
