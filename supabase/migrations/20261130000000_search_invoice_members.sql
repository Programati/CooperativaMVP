create extension if not exists pg_trgm with schema extensions;

create index if not exists members_member_number_trgm_idx
  on public.members using gin (member_number extensions.gin_trgm_ops);

create index if not exists members_document_number_trgm_idx
  on public.members using gin (document_number extensions.gin_trgm_ops);

create index if not exists profiles_name_trgm_idx
  on public.profiles using gin (name extensions.gin_trgm_ops);

create index if not exists profiles_last_name_trgm_idx
  on public.profiles using gin (last_name extensions.gin_trgm_ops);

create or replace function public.search_invoice_members(p_search text)
returns table (
  member_id uuid,
  member_number text,
  document_number text,
  is_active boolean,
  name text,
  last_name text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  search_term text := btrim(p_search);
begin
  if auth.uid() is null or not public.has_permission('invoices.manage') then
    raise exception 'Permission denied' using errcode = '42501';
  end if;

  if search_term is null or char_length(search_term) < 2 then
    return;
  end if;

  return query
  select
    m.id,
    m.member_number,
    m.document_number,
    m.is_active,
    p.name,
    p.last_name
  from public.members as m
  join public.profiles as p on p.id = m.profile_id
  where m.member_number ilike '%' || search_term || '%'
     or m.document_number ilike '%' || search_term || '%'
     or p.name ilike '%' || search_term || '%'
     or p.last_name ilike '%' || search_term || '%'
  order by m.member_number
  limit 20;
end;
$$;

revoke all on function public.search_invoice_members(text) from public, anon;
grant execute on function public.search_invoice_members(text) to authenticated;
