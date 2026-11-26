-- =====================================================================
-- 02_tables_and_constraints.sql
-- Tablas, claves, restricciones e índices.
-- Depende de 01_extensions_and_types.sql.
--
-- Organización:
--   A) CORE reutilizable: profiles, roles, permissions, role_permissions,
--      user_roles, audit_logs
--   B) Módulo cooperativa: members, invoices
--
-- Es idempotente (if not exists). Pensado para ejecutarse en una BD vacía.
-- =====================================================================


-- =====================================================================
-- A) CORE REUTILIZABLE
-- =====================================================================

-- Perfil de cada usuario de auth.users (lo crea el trigger handle_new_user).
-- must_change_password = true obliga al usuario a cambiar la contraseña
-- temporal antes de poder operar (ver funciones auxiliares RLS).
create table if not exists public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  name                 text not null,
  last_name            text not null,
  phone                text,
  status               public.profile_status not null default 'pending',
  must_change_password boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint profiles_name_length      check (length(btrim(name)) between 2 and 50),
  constraint profiles_name_trimmed     check (name = btrim(name)),
  constraint profiles_last_name_length check (length(btrim(last_name)) between 2 and 50),
  constraint profiles_last_name_trimmed check (last_name = btrim(last_name)),
  constraint profiles_phone_length     check (phone is null or length(phone) <= 30)
);

-- Roles. is_system = true protege al rol (ver trigger protect_system_roles).
create table if not exists public.roles (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  description text,
  is_system   boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint roles_code_format        check (code ~ '^[a-z][a-z0-9_.-]{1,49}$'),
  constraint roles_name_length        check (length(btrim(name)) between 2 and 60),
  constraint roles_description_length check (description is null or length(description) <= 250)
);

-- Catálogo de permisos (se llena por migración/seed, no desde la app).
create table if not exists public.permissions (
  code        text primary key,
  module      text not null,
  name        text not null,
  description text,

  constraint permissions_code_format       check (code ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'),
  constraint permissions_code_module       check (starts_with(code, module || '.')),
  constraint permissions_name_length       check (length(btrim(name)) between 2 and 80),
  constraint permissions_description_length check (description is null or length(description) <= 250)
);

-- Permisos de cada rol.
create table if not exists public.role_permissions (
  role_id         uuid not null references public.roles (id) on delete cascade,
  permission_code text not null references public.permissions (code)
                    on update cascade on delete restrict,

  primary key (role_id, permission_code)
);

-- Roles asignados a cada usuario.
create table if not exists public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,

  primary key (user_id, role_id)
);

-- Auditoría append-only: solo la escribe el trigger audit_row_change
-- (SECURITY DEFINER). La app únicamente puede leerla.
create table if not exists public.audit_logs (
  id         bigint generated always as identity primary key,
  table_name text not null,
  record_id  text,                    -- id de la fila; null en tablas con PK compuesta
  action     text not null,
  actor_id   uuid,                    -- auth.uid(); null si fue backend/SQL directo
  old_data   jsonb,
  new_data   jsonb,
  created_at timestamptz not null default now(),

  constraint audit_logs_action_valid check (action in ('INSERT', 'UPDATE', 'DELETE'))
);


-- =====================================================================
-- B) MÓDULO COOPERATIVA
-- =====================================================================

create table if not exists public.members (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null unique references public.profiles (id) on delete restrict,
  member_number   text not null unique,
  document_number text not null unique,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint members_member_number_length  check (length(btrim(member_number)) between 1 and 30),
  constraint members_member_number_trimmed check (member_number = btrim(member_number)),
  constraint members_document_number_length  check (length(btrim(document_number)) between 6 and 20),
  constraint members_document_number_trimmed check (document_number = btrim(document_number))
);

-- Una factura por socio y período.
-- period: siempre el día 1 del mes.
-- file_path: ruta dentro del bucket 'invoices' (igual a storage.objects.name),
--            sin '/' inicial y con extensión .pdf.
create table if not exists public.invoices (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid not null references public.members (id) on delete restrict,
  invoice_number text not null unique,
  period         date not null,
  file_path      text not null unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint invoices_member_period_unique unique (member_id, period),
  constraint invoices_number_length  check (length(btrim(invoice_number)) between 1 and 50),
  constraint invoices_number_trimmed check (invoice_number = btrim(invoice_number)),
  constraint invoices_period_first_day check (period = date_trunc('month', period)::date),
  constraint invoices_file_path_format check (file_path ~* '\.pdf$' and file_path !~ '^/')
);


-- =====================================================================
-- ÍNDICES
-- Las PK y UNIQUE ya crean su índice. Aquí solo se agregan los que faltan.
-- =====================================================================

-- FK sin índice propio (aceleran joins, has_permission y los ON DELETE/UPDATE).
create index if not exists idx_user_roles_role_id
  on public.user_roles (role_id);

create index if not exists idx_role_permissions_permission_code
  on public.role_permissions (permission_code);

-- invoices: el UNIQUE (member_id, period) ya cubre las consultas por socio
-- ordenadas por período. Este índice cubre los listados por período.
create index if not exists idx_invoices_period
  on public.invoices (period desc);

-- audit_logs: consultas por tabla y fecha.
create index if not exists idx_audit_logs_table_created
  on public.audit_logs (table_name, created_at desc);
