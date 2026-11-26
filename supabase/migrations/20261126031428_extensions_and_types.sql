-- =====================================================================
-- 01_extensions_and_types.sql
-- Extensiones y tipos personalizados. No depende de ningún otro archivo.
-- Ejecutar primero. Es idempotente.
-- =====================================================================


-- =====================================================================
-- 1. Extensiones
-- =====================================================================

-- pgcrypto en el schema 'extensions' (convención de Supabase).
-- gen_random_uuid() ya es nativa en PostgreSQL 13+; la extensión queda
-- disponible por si el proyecto necesita hashing o cifrado más adelante.
create extension if not exists pgcrypto with schema extensions;


-- =====================================================================
-- 2. Tipos personalizados
-- =====================================================================

-- Estado del perfil:
--   pending  -> creado, sin acceso a operar
--   active   -> puede operar en el sistema
--   inactive -> bloqueado
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'profile_status'
  ) then
    create type public.profile_status as enum ('pending', 'active', 'inactive');
  end if;
end;
$$;
