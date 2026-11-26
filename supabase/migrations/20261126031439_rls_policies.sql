-- =====================================================================
-- 05_rls_policies.sql
-- Row Level Security. Depende de 02, 03 y 04.
--
-- Orden: (1) activar RLS, (2) privilegios mínimos (GRANT/REVOKE),
--        (3) políticas por tabla y operación, (4) bucket y políticas de Storage.
--
-- Permisos que usan las políticas (se crean en 06_seed.sql):
--   users.manage    -> perfiles y asignación de roles
--   roles.manage    -> roles y sus permisos
--   members.manage  -> socios
--   invoices.manage -> facturas y sus PDFs
--   audit.read      -> lectura de la auditoría
--
-- Una sola política por tabla y operación (evita políticas permisivas
-- solapadas). Las funciones se invocan como (select fn()) para que
-- Postgres las evalúe una vez por consulta y no por fila.
-- Ejecutar sobre una BD vacía: si existieran políticas con otros nombres
-- de una versión anterior, habría que eliminarlas antes.
-- =====================================================================


-- =====================================================================
-- 1. Activar RLS en las 8 tablas
--    Sin política = sin acceso (deny by default).
-- =====================================================================

alter table public.profiles         enable row level security;
alter table public.roles            enable row level security;
alter table public.permissions      enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles       enable row level security;
alter table public.audit_logs       enable row level security;
alter table public.members          enable row level security;
alter table public.invoices         enable row level security;


-- =====================================================================
-- 2. Privilegios mínimos
--    Supabase otorga ALL por defecto a anon y authenticated: se revoca
--    todo y se concede solo lo necesario, con UPDATE/INSERT por columna
--    para que id, created_at, updated_at e is_system no se toquen.
--    service_role no se toca (backend, ignora RLS).
-- =====================================================================

revoke all on public.profiles         from anon, authenticated;
revoke all on public.roles            from anon, authenticated;
revoke all on public.permissions      from anon, authenticated;
revoke all on public.role_permissions from anon, authenticated;
revoke all on public.user_roles       from anon, authenticated;
revoke all on public.audit_logs       from anon, authenticated;
revoke all on public.members          from anon, authenticated;
revoke all on public.invoices         from anon, authenticated;

-- profiles: sin INSERT (lo crea el trigger) ni DELETE (cascada desde auth.users).
-- must_change_password no es editable desde la app.
grant select                                                 on public.profiles         to authenticated;
grant update (name, last_name, phone, status)                on public.profiles         to authenticated;

-- roles: is_system no se puede escribir desde la app (siempre false).
grant select                                                 on public.roles            to authenticated;
grant insert (code, name, description, is_active)            on public.roles            to authenticated;
grant update (code, name, description, is_active)            on public.roles            to authenticated;
grant delete                                                 on public.roles            to authenticated;

grant select                                                 on public.permissions      to authenticated;  -- catálogo: se escribe por migración/seed
grant select, insert, delete                                 on public.role_permissions to authenticated;
grant select, insert, delete                                 on public.user_roles       to authenticated;
grant select                                                 on public.audit_logs       to authenticated;  -- append-only: la escribe el trigger

-- members: sin INSERT directo (se crea con register_member) ni DELETE
-- (se desactiva con is_active = false).
grant select                                                 on public.members          to authenticated;
grant update (member_number, document_number, is_active)     on public.members          to authenticated;

grant select                                                 on public.invoices         to authenticated;
grant insert (member_id, invoice_number, period, file_path)  on public.invoices         to authenticated;
grant update (invoice_number, period, file_path)             on public.invoices         to authenticated;
grant delete                                                 on public.invoices         to authenticated;


-- =====================================================================
-- 3. Políticas por tabla
-- =====================================================================

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------

-- SELECT: cada usuario lee su propio perfil aunque esté 'pending',
-- 'inactive' o con cambio de clave pendiente (la app necesita su estado).
-- users.manage lee todos; members.manage lee los perfiles de socios.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.has_permission('users.manage'))
    or (
      (select public.has_permission('members.manage'))
      and exists (select 1 from public.members m where m.profile_id = profiles.id)
    )
  );

-- UPDATE: solo users.manage. El socio no edita su perfil.
-- El trigger protect_profile_status controla los cambios de status.
drop policy if exists profiles_update on public.profiles;
create policy profiles_update
  on public.profiles for update to authenticated
  using      ((select public.has_permission('users.manage')))
  with check ((select public.has_permission('users.manage')));

-- ---------------------------------------------------------------------
-- roles
-- ---------------------------------------------------------------------

-- SELECT: roles.manage y users.manage ven todos (users.manage necesita
-- el listado para asignar roles); un usuario operativo ve los suyos.
drop policy if exists roles_select on public.roles;
create policy roles_select
  on public.roles for select to authenticated
  using (
    (select public.has_permission('roles.manage'))
    or (select public.has_permission('users.manage'))
    or (
      (select public.is_active_user())
      and exists (
        select 1 from public.user_roles ur
        where ur.role_id = roles.id and ur.user_id = (select auth.uid())
      )
    )
  );

-- Los roles de sistema los protege el trigger protect_system_roles.
drop policy if exists roles_insert on public.roles;
create policy roles_insert
  on public.roles for insert to authenticated
  with check ((select public.has_permission('roles.manage')));

drop policy if exists roles_update on public.roles;
create policy roles_update
  on public.roles for update to authenticated
  using      ((select public.has_permission('roles.manage')))
  with check ((select public.has_permission('roles.manage')));

drop policy if exists roles_delete on public.roles;
create policy roles_delete
  on public.roles for delete to authenticated
  using ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- permissions (catálogo de solo lectura para la app)
-- ---------------------------------------------------------------------

drop policy if exists permissions_select on public.permissions;
create policy permissions_select
  on public.permissions for select to authenticated
  using ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- role_permissions
-- Los permisos de roles de sistema los protege protect_role_permissions.
-- ---------------------------------------------------------------------

drop policy if exists role_permissions_select on public.role_permissions;
create policy role_permissions_select
  on public.role_permissions for select to authenticated
  using ((select public.has_permission('roles.manage')));

drop policy if exists role_permissions_insert on public.role_permissions;
create policy role_permissions_insert
  on public.role_permissions for insert to authenticated
  with check ((select public.has_permission('roles.manage')));

drop policy if exists role_permissions_delete on public.role_permissions;
create policy role_permissions_delete
  on public.role_permissions for delete to authenticated
  using ((select public.has_permission('roles.manage')));

-- ---------------------------------------------------------------------
-- user_roles
-- Asignar o quitar el rol admin lo restringe protect_user_roles.
-- ---------------------------------------------------------------------

-- SELECT: un usuario operativo ve sus propios roles; users.manage ve todos.
drop policy if exists user_roles_select on public.user_roles;
create policy user_roles_select
  on public.user_roles for select to authenticated
  using (
    (user_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.has_permission('users.manage'))
  );

drop policy if exists user_roles_insert on public.user_roles;
create policy user_roles_insert
  on public.user_roles for insert to authenticated
  with check ((select public.has_permission('users.manage')));

drop policy if exists user_roles_delete on public.user_roles;
create policy user_roles_delete
  on public.user_roles for delete to authenticated
  using ((select public.has_permission('users.manage')));

-- ---------------------------------------------------------------------
-- audit_logs (solo lectura; no hay política de escritura)
-- ---------------------------------------------------------------------

drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select
  on public.audit_logs for select to authenticated
  using ((select public.has_permission('audit.read')));

-- ---------------------------------------------------------------------
-- members
-- current_member_id() ya exige socio activo, perfil activo y sin cambio
-- de clave pendiente.
-- ---------------------------------------------------------------------

-- SELECT: el socio ve su propia fila; members.manage e invoices.manage
-- ven todos (el panel de facturas necesita listar socios).
drop policy if exists members_select on public.members;
create policy members_select
  on public.members for select to authenticated
  using (
    id = (select public.current_member_id())
    or (select public.has_permission('members.manage'))
    or (select public.has_permission('invoices.manage'))
  );

-- INSERT: sin política a propósito; el alta se hace con register_member().
-- DELETE: sin política; se desactiva con is_active = false.
drop policy if exists members_update on public.members;
create policy members_update
  on public.members for update to authenticated
  using      ((select public.has_permission('members.manage')))
  with check ((select public.has_permission('members.manage')));

-- ---------------------------------------------------------------------
-- invoices
-- ---------------------------------------------------------------------

-- SELECT: el socio solo ve sus facturas; no puede crear ni modificar.
drop policy if exists invoices_select on public.invoices;
create policy invoices_select
  on public.invoices for select to authenticated
  using (
    member_id = (select public.current_member_id())
    or (select public.has_permission('invoices.manage'))
  );

drop policy if exists invoices_insert on public.invoices;
create policy invoices_insert
  on public.invoices for insert to authenticated
  with check ((select public.has_permission('invoices.manage')));

drop policy if exists invoices_update on public.invoices;
create policy invoices_update
  on public.invoices for update to authenticated
  using      ((select public.has_permission('invoices.manage')))
  with check ((select public.has_permission('invoices.manage')));

drop policy if exists invoices_delete on public.invoices;
create policy invoices_delete
  on public.invoices for delete to authenticated
  using ((select public.has_permission('invoices.manage')));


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

-- SELECT: invoices.manage descarga todo; el socio solo los PDFs de sus facturas.
drop policy if exists invoices_storage_select on storage.objects;
create policy invoices_storage_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'invoices'
    and (
      (select public.has_permission('invoices.manage'))
      or exists (
        select 1
        from public.invoices i
        where i.file_path = storage.objects.name
          and i.member_id = (select public.current_member_id())
      )
    )
  );

-- Escritura: solo invoices.manage.
drop policy if exists invoices_storage_insert on storage.objects;
create policy invoices_storage_insert
  on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));

drop policy if exists invoices_storage_update on storage.objects;
create policy invoices_storage_update
  on storage.objects for update to authenticated
  using      (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')))
  with check (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));

drop policy if exists invoices_storage_delete on storage.objects;
create policy invoices_storage_delete
  on storage.objects for delete to authenticated
  using (bucket_id = 'invoices' and (select public.has_permission('invoices.manage')));
