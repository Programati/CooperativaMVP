create type public.profile_status as enum ('pending', 'active', 'inactive');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  last_name   text not null,
  phone       text,
  status      public.profile_status not null default 'pending',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint profiles_name_length check (length(btrim(name)) between 2 and 50),
  constraint profiles_last_name_length check (length(btrim(last_name)) between 2 and 50),
  constraint profiles_phone_length check (phone is null or length(phone) <= 30)
);


create table public.roles (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  description text,
  is_system   boolean not null default false,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint roles_code_format check (code ~ '^[a-z][a-z0-9_.-]{1,49}$'),
  constraint roles_name_length check (length(btrim(name)) between 2 and 60),
  constraint roles_description_length check (description is null or length(description) <= 250)
);

create table public.permissions (
  code        text primary key,
  module      text not null,
  name        text not null,
  description text,

  constraint permissions_code_format check (code ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'),
  constraint permissions_code_module check (starts_with(code, module || '.')),
  constraint permissions_name_length check (length(btrim(name)) between 2 and 80),
  constraint permissions_description_length check (description is null or length(description) <= 250)
);

create table public.role_permissions (
  role_id         uuid not null references public.roles (id) on delete cascade,
  permission_code text not null references public.permissions (code)
                    on update cascade on delete restrict,

  primary key (role_id, permission_code)
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete restrict,

  primary key (user_id, role_id)
);


create table public.members (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null unique references public.profiles (id) on delete restrict,
  member_number   text not null unique,
  document_number text not null unique,
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint members_member_number_length check (length(btrim(member_number)) between 1 and 30),
  constraint members_document_number_length check (length(btrim(document_number)) between 6 and 20)
);

create table public.invoices (
  id             uuid primary key default gen_random_uuid(),
  member_id      uuid not null references public.members (id) on delete restrict,
  invoice_number text not null unique,
  period         date not null,
  file_path      text not null unique,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint invoices_number_length check (length(btrim(invoice_number)) between 1 and 50)
);

create index idx_invoices_member_period on public.invoices (member_id, period desc);
create index idx_invoices_period on public.invoices (period desc);
