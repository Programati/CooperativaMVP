-- Nueva migración: agregar email sincronizado desde auth.users
alter table public.profiles
  add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is distinct from u.email;

alter table public.profiles
  alter column email set not null,
  add constraint profiles_email_unique unique (email);

-- Actualizar handle_new_user() para incluir new.email en el INSERT
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name      text := btrim(new.raw_user_meta_data ->> 'name');
  v_last_name text := btrim(new.raw_user_meta_data ->> 'last_name');
begin
  if v_name is null or length(v_name) not between 2 and 50 then
    raise exception 'user_metadata.name es obligatorio (2 a 50 caracteres)';
  end if;

  if v_last_name is null or length(v_last_name) not between 2 and 50 then
    raise exception 'user_metadata.last_name es obligatorio (2 a 50 caracteres)';
  end if;

  insert into public.profiles (id, email, name, last_name, phone, status, must_change_password)
  values (
    new.id,
    new.email,
    v_name,
    v_last_name,
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    coalesce(nullif(new.raw_app_meta_data ->> 'status', ''), 'pending')::public.profile_status,
    coalesce((new.raw_app_meta_data ->> 'must_change_password')::boolean, false)
  );

  return new;
end;
$$;

-- Mantener sincronizado si cambia el email en auth.users
create or replace function public.handle_user_email_changed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set email = new.email
  where id = new.id
    and email is distinct from new.email;

  return null;
end;
$$;

revoke execute on function public.handle_user_email_changed()
  from public, anon, authenticated;

create or replace trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_changed();