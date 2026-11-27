-- Sincroniza el cambio de clave obligatorio desde app_metadata.
-- Supabase Auth escribe app_metadata después del INSERT en auth.users,
-- por eso handle_new_user no llega a ver el flag.
-- Este trigger solo bloquea (true); la liberación la sigue haciendo
-- handle_password_changed al cambiar la contraseña.

create or replace function public.handle_password_change_required()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set must_change_password = true
  where id = new.id
    and not must_change_password;

  return null;
end;
$$;

-- Función de trigger: nadie la invoca directamente.
revoke execute on function public.handle_password_change_required()
  from public, anon, authenticated;

create or replace trigger on_auth_user_password_change_required
  after update of raw_app_meta_data on auth.users
  for each row
  when (
    (new.raw_app_meta_data ->> 'must_change_password') = 'true'
    and (old.raw_app_meta_data ->> 'must_change_password') is distinct from 'true'
  )
  execute function public.handle_password_change_required();