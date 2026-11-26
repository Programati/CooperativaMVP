-- =====================================================================
-- 06_seed.sql
-- Datos iniciales. Depende de 01 a 05.
-- Orden: (1) permisos, (2) roles de sistema, (3) permisos por rol,
--        (4) plantilla para crear el primer administrador (comentada).
-- Es idempotente: se puede ejecutar más de una vez sin duplicar datos.
-- Se ejecuta con auth.uid() nulo (migración / SQL Editor), por lo que los
-- triggers de protección lo permiten.
-- =====================================================================


-- =====================================================================
-- 1. Catálogo de permisos
--    Son los que usan las políticas de 05_rls_policies.sql.
-- =====================================================================

insert into public.permissions (code, module, name, description) values
  ('users.manage',    'users',    'Gestionar usuarios', 'Gestionar perfiles, su estado y la asignación de roles'),
  ('roles.manage',    'roles',    'Gestionar roles',    'Gestionar roles y sus permisos'),
  ('members.manage',  'members',  'Gestionar socios',   'Crear, editar y desactivar socios'),
  ('invoices.manage', 'invoices', 'Gestionar facturas', 'Gestionar facturas y sus archivos PDF'),
  ('audit.read',      'audit',    'Consultar auditoría', 'Leer el registro de auditoría')
on conflict (code) do update
  set module      = excluded.module,
      name        = excluded.name,
      description = excluded.description;


-- =====================================================================
-- 2. Roles de sistema
--    No se pueden eliminar, desactivar ni cambiar su code
--    (trigger protect_system_roles).
-- =====================================================================

insert into public.roles (code, name, description, is_system, is_active) values
  ('admin',  'Administrador', 'Acceso total a la gestión del portal', true, true),
  ('member', 'Socio',         'Socio de la cooperativa',              true, true)
on conflict (code) do nothing;


-- =====================================================================
-- 3. Permisos por rol
--    admin:  todos los permisos del catálogo.
--    member: ninguno; el socio accede a sus datos mediante
--            current_member_id() en las políticas RLS, no por permisos.
--    Los permisos de roles de sistema solo se tocan desde migraciones
--    o service_role (trigger protect_role_permissions).
-- =====================================================================

insert into public.role_permissions (role_id, permission_code)
select r.id, p.code
from public.roles r
cross join public.permissions p
where r.code = 'admin'
on conflict do nothing;


-- =====================================================================
-- 4. Primer administrador (MANUAL)
--    Nadie tiene permisos al inicio, así que el primer admin se crea
--    desde el SQL Editor o la CLI (auth.uid() es null).
--      a) Crear el usuario con la API Admin de Auth (service_role) y
--         user_metadata { "name": "...", "last_name": "..." }.
--         handle_new_user rechaza usuarios sin esos datos.
--      b) Reemplazar el email y ejecutar el bloque.
-- =====================================================================

-- update public.profiles
-- set status = 'active'
-- where id = (select id from auth.users where email = 'admin@ejemplo.com');
--
-- insert into public.user_roles (user_id, role_id)
-- select u.id, r.id
-- from auth.users u
-- cross join public.roles r
-- where u.email = 'admin@ejemplo.com'
--   and r.code = 'admin'
-- on conflict do nothing;