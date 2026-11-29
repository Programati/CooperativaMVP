create or replace function public.has_permissions(p_codes text[])
returns text[]
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(distinct rp.permission_code), '{}')
  from public.profiles p
  join public.user_roles ur       on ur.user_id = p.id
  join public.roles r             on r.id = ur.role_id and r.is_active
  join public.role_permissions rp on rp.role_id = r.id
  where p.id = auth.uid()
    and p.status = 'active'
    and not p.must_change_password
    and rp.permission_code = any(p_codes);
$$;

revoke execute on function public.has_permissions(text[]) from public, anon;
grant execute on function public.has_permissions(text[]) to authenticated;