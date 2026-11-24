# Stack Tecnológico — CooperativaMVP

Respetar cada ítem. Mantener el alcance simple del MVP: no agregar librerías ni capas de abstracción innecesarias.

## 1. Entorno y Core

- [ ] Gestor de paquetes: `pnpm`
- [ ] Lenguaje: TypeScript con `"erasableSyntaxOnly": true` en `tsconfig.json` (sin `enum` ni `namespace`; usar `as const` y tipos derivados)
- [ ] Framework: Next.js (App Router)
- [ ] UI: React
- [ ] Calidad: ESLint + Prettier
- [ ] Verificación local: `pnpm check` (`format:check`, `lint`, `typecheck`) y `pnpm check:full` (suma `build`)

## 2. Enrutamiento y Comunicación

- [ ] Flujo web interno: Server Components (lectura) y Server Actions (mutaciones) → Servicios en `src/core/services/`
- [ ] Descarga de archivos: Generación de *Signed URLs* temporales desde Server Actions / Servicios (nunca exponer rutas públicas)

## 3. Supabase

- [ ] Base de datos: PostgreSQL (esquema single-tenant definido en `01_schema.sql` – `04_seed.sql`)
- [ ] Seguridad: RLS habilitado en las 7 tablas (`profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `members`, `invoices`), combinado con `REVOKE ALL` y `GRANT` mínimos explícitos (`03_rls.sql`)
- [ ] Autorización:
  - Por permisos (`modulo.accion`) mediante `public.has_permission(p_code)` para operaciones administrativas (`users.manage`, `roles.manage`, `members.manage`, `invoices.manage`)
  - Por propiedad mediante `public.current_member_id()` para que cada socio acceda únicamente a sus propias facturas
  - Todas las funciones auxiliares en `public` con `SECURITY DEFINER`, `STABLE`, `SET search_path = public` y ejecución restringida a `authenticated`
- [ ] Auth: Supabase Auth con `@supabase/ssr` (cookies y Middleware de protección de rutas). Registro público desactivado
- [ ] Clave `service_role` (`SUPABASE_SERVICE_ROLE_KEY`):
  - Solo servidor, nunca `NEXT_PUBLIC_`
  - Validada de forma perezosa con `getServiceRoleKey()` en `src/lib/env.ts` (no al importar el módulo, ya que `env.ts` también se usa en cliente)
  - Cliente aislado en `src/lib/supabase/admin.ts` (`createAdminClient()`, sin persistencia de sesión y instanciado por petición)
  - Uso exclusivo para la API de administración de Auth: alta de usuarios (`auth.admin.createUser` enviando `name`, `last_name` y `phone` en `user_metadata`) y bloqueo/desbloqueo de cuentas inactivas (`ban_duration`)
- [ ] Archivos: Supabase Storage en bucket privado `invoices` (solo `application/pdf`, máx. 10 MB), protegido por políticas RLS en `storage.objects` vinculadas a `public.invoices.file_path`

## 4. Estado y Validación

- [ ] Validación y DTOs: Zod (esquemas compartidos entre formularios cliente y Server Actions)
- [ ] Fetch inicial: Server Components directamente contra Supabase
- [ ] Revalidación: `revalidatePath` desde Server Actions tras crear/editar socios, cambiar estados o subir facturas

## 5. Diseño y Estilos

- [ ] CSS: Tailwind CSS
- [ ] Componentes base: `shadcn/ui` (sobre Radix UI)
- [ ] Iconos: Lucide React
- [ ] Notificaciones: Sonner (`toast`)
- [ ] Estados de carga: `<Skeleton>` de `shadcn/ui` y archivos `loading.tsx` de Next.js

## 6. Testing e Infraestructura

- [ ] Testing unitario (opcional/lógica crítica): Vitest para esquemas Zod y servicios
- [ ] Hosting: Vercel (despliegue estándar de Next.js)