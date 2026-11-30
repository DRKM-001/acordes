-- Public facts about an org for its share card / public page (member lists stay private).
create or replace function public.org_member_count(p_org uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.org_members where org_id = p_org;
$$;
grant execute on function public.org_member_count(uuid) to anon, authenticated;
