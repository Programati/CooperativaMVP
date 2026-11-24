-- =====================================================================
-- 03_rls.sql
-- Row Level Security del MVP. Depende de 01_schema.sql y 02_functions_triggers.sql.
-- Orden: (1) activar RLS, (2) privilegios mínimos (GRANT/REVOKE),
--        (3) políticas por tabla, (4) bucket y políticas de Storage.
--
-- Permisos que usan las políticas (deben existir en 04_seed.sql):
--   users.manage    -> gestionar perfiles y asignación de roles
--   roles.manage    -> gestionar roles y sus permisos
--   members.manage  -> gestionar socios
--   invoices.manage -> gestionar facturas y sus PDFs
--
-- Convención de rendimiento: las funciones se invocan como (select fn())
-- para que Postgres las evalúe una sola vez por consulta y no por fila.
-- =====================================================================


-- =====================================================================
-- 1. Activar RLS en las 7 tablas
--    Sin política = sin acceso (deny by default).
-- =====================================================================

alter table public.profiles         enable row level security;
alter table public.roles            enable row level security;
alter table public.permissions      enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles       enable row level security;
alter table public.members          enable row level security;
alter table public.invoices         enable row level security;


-- =====================================================================
-- 2. Privilegios mínimos
--    Supabase otorga ALL por defecto a anon y authenticated.
--    Se revoca todo y se concede solo lo que las políticas necesitan.
--    service_role no se toca (backend, ignora RLS).
-- =====================================================================

revoke all on public.profiles         from anon, authenticated;
revoke all on public.roles            from anon, authenticated;
revoke all on public.permissions      from anon, authenticated;
revoke all on public.role_permissions from anon, authenticated;
revoke all on public.user_roles       from anon, authenticated;
revoke all on public.members          from anon, authenticated;
revoke all on public.invoices         from anon, authenticated;

-- profiles: sin INSERT (lo crea el trigger) ni DELETE (cascada desde auth.users).
-- UPDATE solo sobre columnas editables; el cambio de status lo controla el trigger.
grant select                                         on public.profiles         to authenticated;
grant update (name, last_name, phone, status)        on public.profiles         to authenticated;

grant select, insert, update, delete                 on public.roles            to authenticated;
grant select                                         on public.permissions      to authenticated;  -- catálogo: se escribe por migración/seed
grant select, insert, delete                         on public.role_permissions to authenticated;
grant select, insert, delete                         on public.user_roles       to authenticated;

-- members: sin DELETE; se desactiva con is_active = false.
grant select, insert, update                         on public.members          to authenticated;
grant select, insert, update, delete                 on public.invoices         to authenticated;


-- =====================================================================
-- 3. Políticas por tabla
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------

-- Cada usuario lee su propio perfil aunque esté 'pending' o 'inactive'
-- (la app necesita conocer su estado). No es una operación de negocio.
create policy profiles_select_own
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_select_admin
  on public.profiles for select to authenticated
  using ((select public.has_permission('users.manage')));

-- Solo un usuario activo edita su propio perfil (status lo protege el trigger).
create policy profiles_update_own
  on public.profiles for update to authenticated
  using      (id = (select auth.uid()) and (select public.is_active_user()))
  with check (id = (select auth.uid()) and (select public.is_active_user()));

create policy profiles_update_admin
  on public.profiles for update to authenticated
  using      ((select public.has_permission('users.manage')))
  with check ((select public.has_permission('users.manage')));

-- ---------------------------------------------------------------------
-- roles
-- ---------------------------------------------------------------------

-- Un usuario activo lee el código y nombre de los roles que tiene asignados.
create policy roles_select_assigned
  on public.roles for select to authenticated
  using (
    (select public.is_active_user())
    and exists (
      select 1 from public.user_roles ur
      where ur.role_id = roles.id and ur.user_id = (select auth.uid())
    )
  );

-- Los roles de sistema los protege el trigger protect_system_roles.
create policy roles_manage
  on public.roles for all to authenticated
  using      ((select public.has_permission('roles.manage')))
  with check ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- permissions (catálogo de solo lectura para la app)
-- ---------------------------------------------------------------------

create policy permissions_select_admin
  on public.permissions for select to authenticated
  using ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- role_permissions
-- ---------------------------------------------------------------------

create policy role_permissions_manage
  on public.role_permissions for all to authenticated
  using      ((select public.has_permission('roles.manage')))
  with check ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- user_roles
-- ---------------------------------------------------------------------

-- Un usuario activo ve sus propios roles (útil para la interfaz).
create policy user_roles_select_own
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active_user()));

create policy user_roles_select_admin
  on public.user_roles for select to authenticated
  using ((select public.has_permission('users.manage')));

create policy user_roles_insert_admin
  on public.user_roles for insert to authenticated
  with check ((select public.has_permission('users.manage')));

create policy user_roles_delete_admin
  on public.user_roles for delete to authenticated
  using ((select public.has_permission('users.manage')));

-- ---------------------------------------------------------------------
-- members
-- ---------------------------------------------------------------------

-- current_member_id() ya exige socio activo y perfil activo.
create policy members_select_own
  on public.members for select to authenticated
  using (id = (select public.current_member_id()));

create policy members_select_admin
  on public.members for select to authenticated
  using ((select public.has_permission('members.manage')));

create policy members_insert_admin
  on public.members for insert to authenticated
  with check ((select public.has_permission('members.manage')));

create policy members_update_admin
  on public.members for update to authenticated
  using      ((select public.has_permission('members.manage')))
  with check ((select public.has_permission('members.manage')));

-- ---------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------

-- El socio solo ve sus propias facturas; no puede crear ni modificar.
create policy invoices_select_own
  on public.invoices for select to authenticated
  using (member_id = (select public.current_member_id()));

create policy invoices_manage_admin
  on public.invoices for all to authenticated
  using      ((select public.has_permission('invoices.manage')))
  with check ((select public.has_permission('invoices.manage')));


-- =====================================================================
-- 4. Supabase Storage: bucket privado 'invoices'
-- =====================================================================

-- Bucket privado, solo PDF y máximo 10 MB por archivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoices', 'invoices', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- storage.objects ya tiene RLS activado por Supabase; solo se agregan políticas.
-- Requisito: invoices.file_path debe ser igual a storage.objects.name
-- (ruta dentro del bucket, sin el nombre del bucket).

-- El socio descarga solo los PDFs de sus propias facturas.
create policy invoices_storage_select_own
  on storage.objects for select to authenticated
  using (
    bucket_id = 'invoices'
    and exists (
      select 1
      from public.invoices i
      where i.file_path = storage.objects.name
        and i.member_id = (select public.current_member_id())
    )
  );

-- El administrador de facturas gestiona todos los archivos del bucket.
create policy invoices_storage_select_admin
  on storage.objects for select to authenticated
  using (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));

create policy invoices_storage_insert_admin
  on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));

create policy invoices_storage_update_admin
  on storage.objects for update to authenticated
  using      (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')))
  with check (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));

create policy invoices_storage_delete_admin
  on storage.objects for delete to authenticated
  using (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));
