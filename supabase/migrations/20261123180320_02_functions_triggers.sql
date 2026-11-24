-- =====================================================================
-- 02_functions_triggers.sql
-- Funciones y triggers del MVP. Depende de 01_schema.sql.
-- Orden: (1) updated_at, (2) funciones auxiliares RLS,
--        (3) sincronización auth.users -> profiles, (4) protecciones.
-- =====================================================================


-- =====================================================================
-- 1. Trigger genérico de updated_at
-- =====================================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Se aplica a todas las tablas que tienen columna updated_at.
create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.roles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.members
  for each row execute function public.handle_updated_at();

create trigger set_updated_at
  before update on public.invoices
  for each row execute function public.handle_updated_at();


-- =====================================================================
-- 2. Funciones auxiliares para RLS
--    SECURITY DEFINER + STABLE + search_path fijo (evita recursión en RLS).
-- =====================================================================

-- true si el usuario autenticado tiene status = 'active'.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
  );
$$;

-- true si el usuario está activo y tiene el permiso a través de un rol activo.
create or replace function public.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur       on ur.user_id = p.id
    join public.roles r             on r.id = ur.role_id and r.is_active
    join public.role_permissions rp on rp.role_id = r.id
    where p.id = auth.uid()
      and p.status = 'active'
      and rp.permission_code = p_code
  );
$$;

-- Devuelve members.id del usuario actual (null si no existe o está inactivo).
-- Se exige también perfil activo, para que un usuario no activo no opere.
create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.id
  from public.members m
  join public.profiles p on p.id = m.profile_id
  where m.profile_id = auth.uid()
    and m.is_active
    and p.status = 'active';
$$;

-- Solo usuarios autenticados pueden ejecutarlas (las políticas RLS las invocan).
revoke execute on function public.is_active_user()          from public, anon;
revoke execute on function public.has_permission(text)      from public, anon;
revoke execute on function public.current_member_id()       from public, anon;
grant  execute on function public.is_active_user()          to authenticated;
grant  execute on function public.has_permission(text)      to authenticated;
grant  execute on function public.current_member_id()       to authenticated;


-- =====================================================================
-- 3. Sincronización auth.users -> public.profiles
-- =====================================================================

-- Crea el perfil al registrarse un usuario, leyendo raw_user_meta_data.
-- status queda en 'pending' (default de la tabla).
-- Si name/last_name faltan o no cumplen los CHECK, el registro se rechaza.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, last_name, phone)
  values (
    new.id,
    btrim(new.raw_user_meta_data ->> 'name'),
    btrim(new.raw_user_meta_data ->> 'last_name'),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), '')
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =====================================================================
-- 4. Protección de integridad
-- =====================================================================

-- 4.1 Un usuario común no puede cambiar su propio status.
-- Permitido: backend/service_role/SQL directo (auth.uid() es null)
--            o un usuario con el permiso 'users.manage'.
create or replace function public.protect_profile_status()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if auth.uid() is not null and not public.has_permission('users.manage') then
      raise exception 'No tienes permiso para modificar el status del perfil'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_profile_status
  before update of status on public.profiles
  for each row execute function public.protect_profile_status();

-- 4.2 Los roles de sistema no se eliminan ni cambian su code.
-- También se bloquea quitar la marca is_system, para que no sirva de atajo.
create or replace function public.protect_system_roles()
returns trigger
language plpgsql
as $$
begin
  if old.is_system then
    if tg_op = 'DELETE' then
      raise exception 'No se puede eliminar un rol de sistema (%).', old.code
        using errcode = '42501';
    end if;

    if new.code is distinct from old.code
       or new.is_system is distinct from old.is_system then
      raise exception 'No se puede modificar el code ni is_system de un rol de sistema (%).', old.code
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger protect_system_roles
  before update or delete on public.roles
  for each row execute function public.protect_system_roles();
