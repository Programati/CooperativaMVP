# Supabase CLI y base de datos

Guía de trabajo para las migraciones actuales de CooperativaMVP. La definición de la base de datos vive en `supabase/migrations/`; los nombres y el orden de esos archivos son la referencia vigente.

> Trabaja primero en una base local o de desarrollo. Revisa siempre el destino antes de ejecutar cambios remotos.

## CLI

La CLI `3.4.0` está fijada como dependencia de desarrollo en `package.json` para que el equipo use la misma versión:

```bash
pnpm exec supabase --version
```

Inicia sesión y vincula el proyecto remoto una vez:

```bash
pnpm exec supabase login
pnpm exec supabase projects list
pnpm exec supabase link --project-ref <PROJECT_REF>
```

El token local y `supabase/.temp/` no se versionan. No guardes contraseñas ni claves en el repositorio.

## Migraciones vigentes

`supabase db push` aplica, en orden, las migraciones pendientes registradas en `supabase/migrations/`. La base inicial está dividida así:

| Archivo | Contenido |
| --- | --- |
| `20261126031428_extensions_and_types.sql` | `pgcrypto` y el enum `public.profile_status` |
| `20261126031431_tables_and_constraints.sql` | Tablas, claves, restricciones e índices |
| `20261126031434_functions_and_procedures.sql` | Funciones auxiliares, protección, auditoría, RPC y privilegios `EXECUTE` |
| `20261126031436_triggers.sql` | Automatización, protección, sincronización con Auth y auditoría |
| `20261126031439_rls_policies.sql` | RLS, `GRANT`/`REVOKE`, políticas de tablas y Storage |
| `20261126031441_seed.sql` | Catálogo de permisos y roles de sistema; otorga todos los permisos del catálogo a `admin` |

El seed es la sexta **migración**, no un `supabase/seed.sql` separado. Por eso también se aplica con `db push` y al reconstruir la base local. Los nuevos cambios de esquema, funciones, triggers, permisos o datos del catálogo deben agregarse como una nueva migración; no edites una migración que ya se aplicó en un entorno compartido.

Para ver el estado local/remoto, previsualizar y luego aplicar al proyecto vinculado:

```bash
pnpm exec supabase migration list
pnpm exec supabase db push --remote --dry-run --skip-vault
pnpm exec supabase db push --remote --skip-vault
```

`--remote` es importante: sin él, la CLI apunta a la base local. Revisa el resumen del *dry run* antes de aplicar.
`--skip-vault` evita sincronizar secretos de Vault; este flujo solo pretende aplicar migraciones SQL.

## Desarrollo local

Con Docker disponible:

```bash
pnpm exec supabase start
pnpm exec supabase db reset
pnpm exec supabase status
```

`db reset` reconstruye la base local desde cero y corre las seis migraciones, incluido el catálogo inicial. No borra ni reinicia la base remota. `supabase/config.toml` desactiva el seed de archivos adicional para evitar duplicar la migración `seed`.

La configuración local expone solo el esquema `public` y desactiva el registro público; las cuentas se crean mediante la API Admin en el servidor.

Para crear una migración futura:

```bash
pnpm exec supabase migration new <nombre>
```

Escribe SQL incremental que preserve los datos existentes. `IF NOT EXISTS` no reemplaza una migración versionada ni sincroniza automáticamente un esquema existente.

## Funciones, triggers y permisos actuales

### Funciones y RPC

- `is_active_user()`, `has_permission(text)`, `current_member_id()` y `my_permissions()` son auxiliares estables para RLS y autorización. Exigen perfil activo y que no haya cambio de contraseña pendiente donde corresponde.
- `register_member(uuid, text, text)` crea el vínculo de socio y asigna el rol fijo `member` en una operación atómica. Para usuarios de la app exige `members.manage`; el usuario de Auth y su perfil deben existir antes.
- `set_role_permissions(uuid, text[])` reemplaza atómicamente los permisos de un rol; exige `roles.manage` y los triggers impiden modificar los permisos de roles de sistema.
- Las funciones trigger no son RPC de la app. Su ejecución directa está revocada a `PUBLIC`, `anon` y `authenticated`; las funciones auxiliares/RPC se conceden a `authenticated`. Las operaciones administrativas de Auth se hacen desde el servidor con `service_role`, nunca desde el cliente.

### Triggers

- `set_updated_at`: actualiza `updated_at` en `profiles`, `roles`, `members` e `invoices`.
- `protect_profile_status`: restringe cambios de estado a `users.manage`, impide cambiar el propio estado y protege al último administrador activo.
- `protect_system_roles`: impide eliminar, desactivar o cambiar el código/indicador de los roles de sistema.
- `protect_role_permissions`: protege los permisos de roles de sistema frente a cambios desde una sesión autenticada.
- `protect_user_roles`: protege la asignación del rol `admin` y roles que incluyan `roles.manage`; impide quitar el rol al último administrador activo.
- `on_auth_user_created`: crea `profiles` al crear un usuario en `auth.users`. Requiere `user_metadata.name` y `user_metadata.last_name` de 2 a 50 caracteres; `phone` es opcional. El estado inicial y `must_change_password` provienen de `app_metadata`, con valores predeterminados `pending` y `false`.
- `on_auth_user_password_changed`: limpia `profiles.must_change_password` solo cuando cambia realmente `encrypted_password`.
- `audit_changes`: registra inserciones, cambios y eliminaciones en `profiles`, `roles`, `role_permissions`, `user_roles`, `members` e `invoices`. La app solo tiene lectura de `audit_logs`; la escritura la hace la función de auditoría.

### Permisos y acceso

El seed crea cinco códigos de permiso:

- `users.manage`
- `roles.manage`
- `members.manage`
- `invoices.manage`
- `audit.read`

El rol de sistema `admin` recibe el catálogo completo. El rol `member` no recibe permisos administrativos explícitos: sus lecturas se limitan con políticas basadas en `current_member_id()`. Las políticas RLS aplican a ocho tablas públicas, y el bucket privado `invoices` tiene políticas propias en `storage.objects`. Los permisos de SQL (`GRANT`/`REVOKE`), RLS y las protecciones de triggers son capas distintas; no asumas que una sustituye a otra.

## Primer administrador

Las migraciones crean roles y permisos, pero no usuarios. Crea el usuario desde el servidor usando Supabase Auth Admin (`service_role`) e incluyendo metadatos personales para que `handle_new_user()` pueda crear el perfil:

```ts
await supabaseAdmin.auth.admin.createUser({
  email: "admin@cooperativa.test",
  password: "PasswordSegura123!",
  email_confirm: true,
  user_metadata: {
    name: "Admin",
    last_name: "Cooperativa",
  },
});
```

El perfil se crea como `pending`. Desde SQL Editor, activa el perfil y asígnale el rol inicial (sustituye el email):

```sql
update public.profiles
set status = 'active'
where id = (select id from auth.users where email = 'admin@cooperativa.test');

insert into public.user_roles (user_id, role_id)
select u.id, r.id
from auth.users u
cross join public.roles r
where u.email = 'admin@cooperativa.test'
  and r.code = 'admin'
on conflict do nothing;
```

Verifica el estado, el rol y el catálogo efectivo:

```sql
select u.email, p.status, r.code as rol, rp.permission_code
from auth.users u
join public.profiles p on p.id = u.id
join public.user_roles ur on ur.user_id = u.id
join public.roles r on r.id = ur.role_id
join public.role_permissions rp on rp.role_id = r.id
where u.email = 'admin@cooperativa.test'
order by rp.permission_code;
```

El administrador activo debe tener los cinco permisos listados arriba.

## Tipos TypeScript

Después de aplicar cambios de esquema, regenera los tipos desde la base local:

```bash
pnpm exec supabase gen types typescript --schema public > /tmp/db.types.ts \
  && mv /tmp/db.types.ts src/core/types/database.types.ts
```

Sin `--remote`, la CLI usa la base local. Para generarlos desde el proyecto remoto vinculado, agrega `--remote`. Generar primero en un temporal evita truncar el archivo de tipos si falla la CLI.

## Comandos de referencia

| Comando | Uso |
| --- | --- |
| `pnpm exec supabase migration new <nombre>` | Crear una migración nueva |
| `pnpm exec supabase migration list` | Comparar migraciones locales y remotas |
| `pnpm exec supabase db reset` | Reconstruir la base local desde migraciones |
| `pnpm exec supabase db push --remote --dry-run --skip-vault` | Previsualizar migraciones remotas pendientes |
| `pnpm exec supabase db push --remote --skip-vault` | Aplicar migraciones al proyecto vinculado |
| `pnpm exec supabase gen types typescript --schema public` | Generar tipos desde la base local |
| `pnpm exec supabase db pull` | Generar una migración a partir de cambios remotos |
