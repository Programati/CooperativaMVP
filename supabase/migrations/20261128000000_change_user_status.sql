-- Serialize account-status changes and administrator-role changes so a
-- concurrent request cannot remove the last active administrator.

create or replace function public.lock_admin_access_changes()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null then
    perform pg_advisory_xact_lock(20261128, 1);
  end if;
  return null;
end;
$$;

drop trigger if exists lock_profile_status_changes on public.profiles;
create trigger lock_profile_status_changes
  before update of status on public.profiles
  for each statement execute function public.lock_admin_access_changes();

drop trigger if exists lock_user_role_changes on public.user_roles;
create trigger lock_user_role_changes
  before insert or delete on public.user_roles
  for each statement execute function public.lock_admin_access_changes();

create or replace function public.protect_profile_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and auth.uid() is not null then
    perform pg_advisory_xact_lock(20261128, 1);

    if not public.has_permission('users.manage') then
      raise exception 'No tienes permiso para modificar el status del perfil'
        using errcode = '42501';
    end if;

    if new.id = auth.uid() then
      raise exception 'No puedes cambiar tu propio status'
        using errcode = '42501';
    end if;

    if old.status = 'active'
       and exists (
         select 1
         from public.user_roles ur
         join public.roles r on r.id = ur.role_id
         where ur.user_id = old.id and r.code = 'admin'
       )
       and not exists (
         select 1
         from public.user_roles ur
         join public.roles r     on r.id = ur.role_id
         join public.profiles p  on p.id = ur.user_id
         where r.code = 'admin'
           and p.status = 'active'
           and p.id <> old.id
       )
    then
      raise exception 'Debe quedar al menos un administrador activo'
        using errcode = '23505';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.protect_user_roles()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id   uuid;
  v_role_id   uuid;
  v_role_code text;
begin
  if tg_op = 'DELETE' then
    v_user_id := old.user_id;
    v_role_id := old.role_id;
  else
    v_user_id := new.user_id;
    v_role_id := new.role_id;
  end if;

  if auth.uid() is not null then
    select r.code into v_role_code
    from public.roles r
    where r.id = v_role_id;

    if v_role_code = 'admin' then
      perform pg_advisory_xact_lock(20261128, 1);
    end if;

    if (
         v_role_code = 'admin'
         or exists (
           select 1
           from public.role_permissions rp
           where rp.role_id = v_role_id
             and rp.permission_code = 'roles.manage'
         )
       )
       and not public.has_permission('roles.manage')
    then
      raise exception 'Asignar o quitar este rol requiere el permiso roles.manage'
        using errcode = '42501';
    end if;

    if v_role_code = 'admin'
       and tg_op = 'DELETE'
       and not exists (
         select 1
         from public.user_roles ur
         join public.profiles p on p.id = ur.user_id
         where ur.role_id = v_role_id
           and ur.user_id <> v_user_id
           and p.status = 'active'
       )
    then
      raise exception 'Debe quedar al menos un administrador activo'
        using errcode = '23505';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create or replace function public.change_user_status(
  p_user_id uuid,
  p_status public.profile_status
)
returns public.profile_status
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_current_status public.profile_status;
begin
  perform pg_advisory_xact_lock(20261128, 1);

  if auth.uid() is null or not public.has_permission('users.manage') then
    raise exception 'No tienes permiso para cambiar el estado de usuarios'
      using errcode = '42501';
  end if;

  if p_status is null or p_status not in ('active', 'inactive') then
    raise exception 'El estado solicitado no es válido'
      using errcode = '23514';
  end if;

  select p.status
  into v_current_status
  from public.profiles p
  where p.id = p_user_id
  for update;

  if not found then
    raise exception 'No se encontró el usuario solicitado'
      using errcode = 'P0002';
  end if;

  if v_current_status = 'pending' then
    raise exception 'La cuenta está pendiente y no puede activarse desde aquí'
      using errcode = '23514';
  end if;

  if p_status = 'inactive' and p_user_id = auth.uid() then
    raise exception 'No puedes desactivar tu propia cuenta'
      using errcode = '42501';
  end if;

  if p_status = 'active'
     and not exists (
       select 1
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       where ur.user_id = p_user_id
         and r.is_active
         and r.code in ('admin', 'member')
     )
  then
    raise exception 'La cuenta no tiene un rol activo'
      using errcode = '23514';
  end if;

  if v_current_status = p_status then
    return v_current_status;
  end if;

  if p_status = 'inactive'
     and v_current_status = 'active'
     and exists (
       select 1
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       where ur.user_id = p_user_id
         and r.code = 'admin'
     )
     and not exists (
       select 1
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       join public.profiles p on p.id = ur.user_id
       where r.code = 'admin'
         and p.status = 'active'
         and p.id <> p_user_id
     )
  then
    raise exception 'Debe quedar al menos un administrador activo'
      using errcode = '23505';
  end if;

  update public.profiles
  set status = p_status
  where id = p_user_id;

  return p_status;
end;
$$;

revoke execute on function public.change_user_status(uuid, public.profile_status)
  from public, anon;
grant execute on function public.change_user_status(uuid, public.profile_status)
  to authenticated;

revoke execute on function public.lock_admin_access_changes()
  from public, anon, authenticated;
