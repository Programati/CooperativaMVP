# Supabase CLI: instalación, migraciones, tipos y primer administrador

Guía operativa para conectar **CooperativaMVP** con Supabase, aplicar las migraciones (`01` a `03`), cargar el seed (`04`), regenerar tipos TypeScript y crear el primer usuario `admin`.

## 1. Alcance

- [ ] Instalar la CLI de Supabase como dependencia de desarrollo del proyecto
- [ ] Iniciar la carpeta `supabase/` y vincular el proyecto remoto
- [ ] Aplicar migraciones y datos iniciales (`seed.sql`)
- [ ] Crear el primer usuario administrador y verificar sus permisos
- [ ] Regenerar `src/core/types/database.types.ts`

> Usar siempre un proyecto Supabase de desarrollo/pruebas antes de tocar producción. La CLI etiqueta como `production` la rama principal de cualquier proyecto remoto; esa etiqueta no indica que sea el entorno productivo real.

## 2. Instalar la CLI

Se instala como dependencia local del proyecto para que todo el equipo use exactamente la misma versión:

```bash
pnpm add -D --save-exact supabase
```

Ejecutar siempre mediante `pnpm exec supabase <comando>`.

### Scripts de build en `pnpm`

Si `pnpm` bloquea el script post-instalación que descarga el binario de la CLI, habilitarlo en `pnpm-workspace.yaml`:

```yaml
allowBuilds:
  supabase: true
```

Luego ejecutar `pnpm install` y verificar:

```bash
pnpm exec supabase --version
```

## 3. Iniciar sesión y vincular el proyecto

1. Autenticarse en la CLI (guarda el token localmente, no se versiona):

```bash
pnpm exec supabase login
```

2. Inicializar la carpeta `supabase/` en la raíz del proyecto:

```bash
pnpm exec supabase init
```

3. Listar proyectos para obtener el `Reference ID`:

```bash
pnpm exec supabase projects list
```

4. Vincular el proyecto local con el remoto:

```bash
pnpm exec supabase link --project-ref <PROJECT_REF>
```

_(Solicitará la contraseña de la base de datos definida al crear el proyecto en Supabase)._

### Qué se versiona en Git

| Archivo / carpeta      | ¿Se versiona? |
| ---------------------- | ------------- |
| `supabase/config.toml` | Sí            |
| `supabase/migrations/` | Sí            |
| `supabase/seed.sql`    | Sí            |
| `supabase/.temp/`      | No            |
| `supabase/.env*`       | No            |

Verificar que `supabase/.temp/` esté incluido en `.gitignore`.

## 4. Estructura de migraciones y seed

Para llevar los scripts SQL diseñados al flujo estándar de Supabase CLI:

1. Crear las migraciones con timestamp correlativo:

```bash
pnpm exec supabase migration new init_schema
pnpm exec supabase migration new functions_triggers
pnpm exec supabase migration new rls_policies
```

2. Copiar el contenido de `01_schema.sql`, `02_functions_triggers.sql` y `03_rls.sql` dentro de cada archivo generado respectivamente en `supabase/migrations/`.
3. Copiar el contenido de `04_seed.sql` dentro de `supabase/seed.sql`.

### Aplicar migraciones al proyecto remoto

Revisar primero qué se va a ejecutar y luego aplicar:

```bash
pnpm exec supabase db push --remote --dry-run
pnpm exec supabase db push --remote
```

> **Nota sobre `seed.sql`:** `db push --remote` ejecuta únicamente los archivos dentro de `supabase/migrations/`. Para cargar los roles y permisos iniciales en el proyecto remoto por primera vez, copiar y ejecutar el contenido de `supabase/seed.sql` en el **SQL Editor** del panel de Supabase (es idempotente, se puede ejecutar varias veces sin duplicar datos).

_(Regla: nunca editar una migración ya aplicada en remoto; para cambios futuros, crear una nueva con `pnpm exec supabase migration new <nombre>`)._

## 5. Primer administrador

Las migraciones y el seed crean roles y permisos, **no usuarios**. El primer administrador se crea una única vez por entorno.

### 5.1 Crear el usuario en Auth (con metadatos obligatorios)

> **Importante:** El trigger `public.handle_new_user()` (`02_functions_triggers.sql`) exige que `name` y `last_name` vengan dentro de `raw_user_meta_data` y cumplan los `CHECK` de `profiles` (entre 2 y 50 caracteres). Si intentas crear el usuario desde el botón **Add user** del panel web de Supabase sin metadatos, la operación fallará.

Créalo mediante el SDK de Supabase (desde tu app o un script puntual con `SUPABASE_SERVICE_ROLE_KEY`):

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

El trigger creará automáticamente su fila en `public.profiles` con `status = 'pending'`.

### 5.2 Activar perfil y asignar rol `admin`

Ejecutar en el **SQL Editor** de Supabase (reemplazando el email):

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

### 5.3 Verificar permisos asignados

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

Resultado esperado: `status = 'active'`, `rol = 'admin'` y los 4 permisos del catálogo:

- `invoices.manage`
- `members.manage`
- `roles.manage`
- `users.manage`

## 6. Regenerar tipos TypeScript

Cada vez que se aplique una migración que modifique el esquema:

```bash
pnpm exec supabase gen types typescript --project-id <PROJECT_REF> > /tmp/db.types.ts && mv /tmp/db.types.ts src/core/types/database.types.ts
```

> **No redirigir directamente** sobre `src/core/types/database.types.ts` (`> src/...`), ya que el shell vacía el archivo antes de ejecutar el comando y, si falla, queda en blanco. Si ocurre por error, restaurar con `git checkout -- src/core/types/database.types.ts`.

Agregar `src/core/types/database.types.ts` a `.prettierignore`.

## 7. Configuración de seguridad en el panel de Supabase

Verificar estos dos ajustes en cada entorno nuevo (local/pruebas/producción):

| Dónde (Panel de Supabase)                                             | Valor requerido | Motivo                                                                                                       |
| --------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------ |
| **Settings → API → Exposed schemas**                                  | Solo `public`   | Mantener el esquema mínimo expuesto en la Data API                                                           |
| **Authentication → Sign In / Providers → Allow new users to sign up** | **Desactivado** | Solo los administradores dan de alta socios mediante `service_role`; evita registros públicos no autorizados |

## 8. Probar RLS y funciones desde el SQL Editor

Para verificar las políticas de seguridad sin alterar datos reales, ejecutar un bloque `do $$ ... $$` que finaliza con `raise exception` (PostgreSQL revierte toda la transacción automáticamente):

```sql
do $$
declare
  v_admin uuid := (select id from auth.users where email = 'admin@cooperativa.test');
  v_n int;
  r text := '';
begin
  -- 1. Simular sesión de administrador autenticado
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin)::text, true);

  select count(*) into v_n from public.profiles;
  r := r || format(E'\n1. Admin lee profiles: %s filas visibles', v_n);

  -- 2. Simular usuario anónimo (sin sesión)
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '', true);
  begin
    select count(*) into v_n from public.profiles;
    r := r || E'\n2. Anon lee profiles: PERMITIDO (ERROR)';
  exception when others then
    r := r || format(E'\n2. Anon lee profiles: rechazado %s (esperado 42501)', sqlstate);
  end;

  -- Limpiar contexto antes de salir
  perform set_config('request.jwt.claims', '', true);
  raise exception E'RESULTADOS:%', r;
end $$;
```

- `reset role` no limpia `request.jwt.claims`: limpiar siempre con `perform set_config('request.jwt.claims', '', true);` si se vuelve al rol `postgres` dentro del mismo bloque.

## 9. Referencia rápida de comandos

| Comando                                         | Uso                                                   |
| ----------------------------------------------- | ----------------------------------------------------- |
| `pnpm exec supabase migration new <nombre>`     | Crear nueva migración vacía en `supabase/migrations/` |
| `pnpm exec supabase db push --remote --dry-run` | Previsualizar migraciones pendientes                  |
| `pnpm exec supabase db push --remote`           | Aplicar migraciones pendientes en remoto              |
| `pnpm exec supabase migration list`             | Comparar estado de migraciones locales vs. remotas    |
| `pnpm exec supabase db pull`                    | Importar cambios hechos manualmente en remoto         |

## 10. Checklist de cierre de entorno

- [ ] `pnpm exec supabase --version` responde correctamente
- [ ] Proyecto vinculado con `supabase link`
- [ ] Migraciones (`01`, `02`, `03`) aplicadas con `db push --remote`
- [ ] `seed.sql` (`04`) ejecutado en el SQL Editor
- [ ] Primer usuario `admin` creado con metadatos (`name`, `last_name`), `status = 'active'` y rol `admin` asignado
- [ ] `src/core/types/database.types.ts` generado y validado con `pnpm check`
- [ ] Registro público desactivado en **Authentication → Providers**
