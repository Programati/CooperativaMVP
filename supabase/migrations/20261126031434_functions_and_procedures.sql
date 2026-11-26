-- =====================================================================
-- 03_functions_and_procedures.sql
-- Funciones del sistema. Depende de 01 y 02.
--
-- Orden:
--   1. updated_at
--   2. Funciones auxiliares para RLS (SECURITY DEFINER + STABLE)
--   3. Sincronización con auth.users
--   4. Funciones de protección (las usan los triggers de 04)
--   5. Auditoría
--   6. RPC atómicas (se llaman desde la app con supabase.rpc)
--   7. Privilegios de ejecución
--
-- Convención: auth.uid() = null significa backend (service_role),
-- migración o SQL directo. Las protecciones solo restringen a usuarios
-- de la app (auth.uid() no nulo).
--
-- Nota: en Supabase, los PROCEDURE no se pueden llamar desde PostgREST;
-- por eso las operaciones atómicas son funciones (cada llamada RPC es una
-- transacción: si algo falla, se revierte todo).
-- =====================================================================


-- =====================================================================
-- 1. updated_at
-- =====================================================================

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;


-- =====================================================================
-- 2. Funciones auxiliares para RLS
--    SECURITY DEFINER + STABLE + search_path fijo (evita recursión en RLS).
--    Un usuario con status != 'active' o con must_change_password = true
--    no opera: todas devuelven falso / null / vacío.
-- =====================================================================

-- true si el usuario autenticado está activo y no tiene cambio de clave pendiente.
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and not p.must_change_password
  );
$$;

-- true si el usuario está operativo y tiene el permiso mediante un rol activo.
create or replace function public.has_permission(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    join public.user_roles ur       on ur.user_id = p.id
    join public.roles r             on r.id = ur.role_id and r.is_active
    join public.role_permissions rp on rp.role_id = r.id
    where p.id = auth.uid()
      and p.status = 'active'
      and not p.must_change_password
      and rp.permission_code = p_code
  );
$$;

-- members.id del usuario actual (null si no es socio, está inactivo
-- o no está operativo).
create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select m.id
  from public.members m
  join public.profiles p on p.id = m.profile_id
  where m.profile_id = auth.uid()
    and m.is_active
    and p.status = 'active'
    and not p.must_change_password;
$$;

-- Permisos del usuario actual (para que la interfaz arme menús y botones).
create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select distinct rp.permission_code
  from public.profiles p
  join public.user_roles ur       on ur.user_id = p.id
  join public.roles r             on r.id = ur.role_id and r.is_active
  join public.role_permissions rp on rp.role_id = r.id
  where p.id = auth.uid()
    and p.status = 'active'
    and not p.must_change_password;
$$;


-- =====================================================================
-- 3. Sincronización con auth.users
-- =====================================================================

-- Crea el perfil al crearse un usuario en auth.users.
--   user_metadata (name, last_name, phone): datos personales.
--   app_metadata  (status, must_change_password): solo lo puede escribir
--     service_role (backend), nunca el propio usuario. Si no vienen,
--     el perfil queda 'pending' y sin cambio de clave pendiente.
-- Si faltan datos obligatorios, el registro se rechaza con un mensaje claro.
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

  insert into public.profiles (id, name, last_name, phone, status, must_change_password)
  values (
    new.id,
    v_name,
    v_last_name,
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    coalesce(nullif(new.raw_app_meta_data ->> 'status', ''), 'pending')::public.profile_status,
    coalesce((new.raw_app_meta_data ->> 'must_change_password')::boolean, false)
  );

  return new;
end;
$$;

-- Cuando cambia la contraseña en auth.users, se libera el cambio pendiente.
-- El trigger solo se dispara si encrypted_password realmente cambió (ver 04).
create or replace function public.handle_password_changed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set must_change_password = false
  where id = new.id
    and must_change_password;

  return null;
end;
$$;


-- =====================================================================
-- 4. Funciones de protección (se enlazan en 04_triggers.sql)
-- =====================================================================

-- 4.1 Cambios de status en profiles.
--   - Solo con users.manage (o backend/SQL directo).
--   - Nadie cambia su propio status.
--   - No se puede desactivar al último administrador activo.
create or replace function public.protect_profile_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and auth.uid() is not null then

    if not public.has_permission('users.manage') then
      raise exception 'No tienes permiso para modificar el status del perfil'
        using errcode = '42501';
    end if;

    if new.id = auth.uid() then
      raise exception 'No puedes cambiar tu propio status'
        using errcode = '42501';
    end if;

    -- Si el perfil es un administrador activo, debe quedar otro activo.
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
      raise exception 'No se puede desactivar al último administrador activo';
    end if;
  end if;

  return new;
end;
$$;

-- 4.2 Roles de sistema: no se eliminan, no cambian code ni is_system
--     y no se pueden desactivar.
create or replace function public.protect_system_roles()
returns trigger
language plpgsql
set search_path = public, pg_temp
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

    if not new.is_active then
      raise exception 'No se puede desactivar un rol de sistema (%).', old.code
        using errcode = '42501';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- 4.3 Permisos de roles de sistema: solo por migración/service_role.
--     Evita que roles.manage se otorgue permisos a través del rol admin.
create or replace function public.protect_role_permissions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role_id   uuid;
  v_is_system boolean;
begin
  if tg_op = 'DELETE' then
    v_role_id := old.role_id;
  else
    v_role_id := new.role_id;
  end if;

  -- Si el rol ya no existe (borrado en cascada de un rol no de sistema),
  -- v_is_system queda null y se permite.
  select r.is_system into v_is_system
  from public.roles r
  where r.id = v_role_id;

  if coalesce(v_is_system, false) and auth.uid() is not null then
    raise exception 'Los permisos de un rol de sistema solo se modifican por migración o service_role'
      using errcode = '42501';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- 4.4 Asignación de roles.
--   - Asignar o quitar el rol 'admin', o cualquier rol que incluya
--     roles.manage, exige además roles.manage (users.manage por sí solo
--     no basta).
--   - No se puede quitar el rol admin al último administrador activo.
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

    -- Roles sensibles: admin o con roles.manage (aunque estén inactivos).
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
      raise exception 'No se puede quitar el rol al último administrador activo';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;


-- =====================================================================
-- 5. Auditoría
-- =====================================================================

-- Registra INSERT/UPDATE/DELETE en audit_logs. Es un trigger AFTER y
-- audit_logs no tiene triggers, así que no puede generar bucles.
-- SECURITY DEFINER: la app no tiene permiso de escritura sobre audit_logs.
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (table_name, record_id, action, actor_id, new_data)
    values (tg_table_name, to_jsonb(new) ->> 'id', tg_op, auth.uid(), to_jsonb(new));

  elsif tg_op = 'UPDATE' then
    insert into public.audit_logs (table_name, record_id, action, actor_id, old_data, new_data)
    values (tg_table_name, to_jsonb(new) ->> 'id', tg_op, auth.uid(), to_jsonb(old), to_jsonb(new));

  else
    insert into public.audit_logs (table_name, record_id, action, actor_id, old_data)
    values (tg_table_name, to_jsonb(old) ->> 'id', tg_op, auth.uid(), to_jsonb(old));
  end if;

  return null;
end;
$$;


-- =====================================================================
-- 6. RPC atómicas
-- =====================================================================

-- Registra un socio: asigna el rol 'member' y crea la fila en members
-- en una sola transacción (todo o nada).
-- Requisito: el usuario ya existe en auth.users (lo crea el backend con
-- service_role) y su perfil ya fue creado por handle_new_user.
-- Solo exige members.manage; el rol que asigna está fijo ('member').
-- SECURITY DEFINER: quien llama no necesita users.manage ni roles.manage.
-- Retorna members.id.
create or replace function public.register_member(
  p_user_id         uuid,
  p_member_number   text,
  p_document_number text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role_id   uuid;
  v_member_id uuid;
begin
  if auth.uid() is not null and not public.has_permission('members.manage') then
    raise exception 'No tienes permiso para registrar socios'
      using errcode = '42501';
  end if;

  select r.id into v_role_id
  from public.roles r
  where r.code = 'member' and r.is_active;

  if v_role_id is null then
    raise exception 'El rol de sistema member no existe o está inactivo';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'No existe un perfil para el usuario %', p_user_id;
  end if;

  begin
    insert into public.user_roles (user_id, role_id)
    values (p_user_id, v_role_id)
    on conflict do nothing;

    insert into public.members (profile_id, member_number, document_number)
    values (p_user_id, btrim(p_member_number), btrim(p_document_number))
    returning id into v_member_id;

  exception
    when unique_violation then
      raise exception 'El usuario ya es socio, o el número de socio / documento ya existe'
        using errcode = '23505';
    when check_violation then
      raise exception 'Número de socio o documento inválido'
        using errcode = '23514';
  end;

  return v_member_id;
end;
$$;

-- Reemplaza el conjunto de permisos de un rol de forma atómica.
-- SECURITY INVOKER: RLS y los triggers de protección siguen aplicando
-- (un rol de sistema no se puede modificar desde la app).
create or replace function public.set_role_permissions(
  p_role_id uuid,
  p_codes   text[]
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_codes text[] := coalesce(p_codes, '{}');
begin
  if not public.has_permission('roles.manage') then
    raise exception 'No tienes permiso para gestionar roles'
      using errcode = '42501';
  end if;

  if not exists (select 1 from public.roles where id = p_role_id) then
    raise exception 'El rol no existe';
  end if;

  begin
    -- Quita los permisos que ya no están en la lista.
    delete from public.role_permissions
    where role_id = p_role_id
      and permission_code <> all (v_codes);

    -- Agrega los que faltan.
    insert into public.role_permissions (role_id, permission_code)
    select distinct p_role_id, c
    from unnest(v_codes) as c
    on conflict do nothing;

  exception
    when foreign_key_violation then
      raise exception 'Alguno de los códigos de permiso no existe'
        using errcode = '23503';
  end;
end;
$$;


-- =====================================================================
-- 7. Privilegios de ejecución
-- =====================================================================

-- Funciones de trigger: nadie las invoca directamente.
revoke execute on function public.handle_updated_at()         from public, anon, authenticated;
revoke execute on function public.handle_new_user()           from public, anon, authenticated;
revoke execute on function public.handle_password_changed()   from public, anon, authenticated;
revoke execute on function public.protect_profile_status()    from public, anon, authenticated;
revoke execute on function public.protect_system_roles()      from public, anon, authenticated;
revoke execute on function public.protect_role_permissions()  from public, anon, authenticated;
revoke execute on function public.protect_user_roles()        from public, anon, authenticated;
revoke execute on function public.audit_row_change()         from public, anon, authenticated;

-- Funciones auxiliares de RLS y RPC: solo usuarios autenticados
-- (service_role conserva sus privilegios por defecto).
revoke execute on function public.is_active_user()                        from public, anon;
revoke execute on function public.has_permission(text)                    from public, anon;
revoke execute on function public.current_member_id()                     from public, anon;
revoke execute on function public.my_permissions()                        from public, anon;
revoke execute on function public.register_member(uuid, text, text)      from public, anon;
revoke execute on function public.set_role_permissions(uuid, text[])     from public, anon;

grant execute on function public.is_active_user()                        to authenticated;
grant execute on function public.has_permission(text)                    to authenticated;
grant execute on function public.current_member_id()                     to authenticated;
grant execute on function public.my_permissions()                        to authenticated;
grant execute on function public.register_member(uuid, text, text)      to authenticated;
grant execute on function public.set_role_permissions(uuid, text[])     to authenticated;