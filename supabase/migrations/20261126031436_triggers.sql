-- =====================================================================
-- 04_triggers.sql
-- Triggers de automatización, protección y auditoría.
-- Depende de 02 (tablas) y 03 (funciones).
--
-- Sin bucles:
--   - Los triggers BEFORE solo modifican la fila que se está escribiendo.
--   - La auditoría es AFTER y escribe en audit_logs, que no tiene triggers.
--   - El trigger sobre auth.users actualiza profiles, y ese UPDATE no toca
--     la columna status, así que no dispara protect_profile_status.
--
-- Es idempotente (create or replace trigger, PostgreSQL 14+).
-- =====================================================================


-- =====================================================================
-- 1. updated_at (todas las tablas que tienen la columna)
-- =====================================================================

create or replace trigger set_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace trigger set_updated_at
  before update on public.roles
  for each row execute function public.handle_updated_at();

create or replace trigger set_updated_at
  before update on public.members
  for each row execute function public.handle_updated_at();

create or replace trigger set_updated_at
  before update on public.invoices
  for each row execute function public.handle_updated_at();


-- =====================================================================
-- 2. Protección de integridad
-- =====================================================================

-- Cambios de status en profiles (permiso, auto-cambio, último admin).
create or replace trigger protect_profile_status
  before update of status on public.profiles
  for each row execute function public.protect_profile_status();

-- Roles de sistema: no eliminar, no cambiar code/is_system, no desactivar.
create or replace trigger protect_system_roles
  before update or delete on public.roles
  for each row execute function public.protect_system_roles();

-- Permisos de roles de sistema: solo migración/service_role.
create or replace trigger protect_role_permissions
  before insert or delete on public.role_permissions
  for each row execute function public.protect_role_permissions();

-- Asignación del rol admin y último administrador.
create or replace trigger protect_user_roles
  before insert or delete on public.user_roles
  for each row execute function public.protect_user_roles();


-- =====================================================================
-- 3. Sincronización con auth.users
-- =====================================================================

-- Crea el perfil al registrarse un usuario.
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Libera must_change_password solo cuando la contraseña realmente cambió.
create or replace trigger on_auth_user_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.handle_password_changed();


-- =====================================================================
-- 4. Auditoría (tablas sensibles)
-- =====================================================================

create or replace trigger audit_changes
  after insert or update or delete on public.profiles
  for each row execute function public.audit_row_change();

create or replace trigger audit_changes
  after insert or update or delete on public.roles
  for each row execute function public.audit_row_change();

create or replace trigger audit_changes
  after insert or update or delete on public.role_permissions
  for each row execute function public.audit_row_change();

create or replace trigger audit_changes
  after insert or update or delete on public.user_roles
  for each row execute function public.audit_row_change();

create or replace trigger audit_changes
  after insert or update or delete on public.members
  for each row execute function public.audit_row_change();

create or replace trigger audit_changes
  after insert or update or delete on public.invoices
  for each row execute function public.audit_row_change();
