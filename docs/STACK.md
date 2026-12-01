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

- [ ] Base de datos: PostgreSQL (esquema single-tenant definido en `supabase/migrations/`, de extensiones y tipos al seed)
- [ ] Seguridad: RLS habilitado en 8 tablas (`profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `audit_logs`, `members`, `invoices`), combinado con `REVOKE ALL` y `GRANT` mínimos explícitos (`20261126031439_rls_policies.sql`)
- [ ] Autorización:
  - Por permisos (`modulo.accion`) mediante `public.has_permission(p_code)` para operaciones administrativas (`users.manage`, `roles.manage`, `members.manage`, `invoices.manage`, `audit.read`)
  - Por propiedad mediante `public.current_member_id()` para que cada socio acceda únicamente a sus propias facturas
  - Funciones auxiliares estables con `SECURITY DEFINER` y `search_path` fijo; RPC y funciones de trigger con privilegios específicos definidos en migraciones
- [ ] Auth: Supabase Auth con `@supabase/ssr` (cookies y Middleware de protección de rutas). Registro público desactivado
- [ ] Clave `service_role` (`SUPABASE_SERVICE_ROLE_KEY`):
  - Solo servidor, nunca `NEXT_PUBLIC_`
  - Validada de forma perezosa con `getServiceRoleKey()` en `src/lib/env.ts` (no al importar el módulo, ya que `env.ts` también se usa en cliente)
  - Cliente aislado en `src/lib/supabase/admin.ts` (`createAdminClient()`, sin persistencia de sesión y instanciado por petición)
  - Uso exclusivo para la API de administración de Auth: alta de usuarios (`auth.admin.createUser` enviando `name`, `last_name` y `phone` en `user_metadata`) y bloqueo/desbloqueo de cuentas inactivas (`ban_duration`)
- [ ] Archivos: Supabase Storage en bucket privado `invoices` (solo `application/pdf`, máx. 10 MB), protegido por políticas RLS en `storage.objects` vinculadas a `public.invoices.file_path`

## 4. Estado y Validación

- [ ] Validación y DTOs: Zod (esquemas compartidos entre formularios cliente y Server Actions)
- [ ] Autenticación y autorización: Supabase SSR y comprobaciones de permisos en el servidor; la caché cliente nunca es fuente de verdad para sesión, rol o permisos
- [ ] Lecturas iniciales y protegidas: Server Components / Server Actions y servicios de `src/core/services/`; los componentes cliente no consultan Supabase directamente
- [ ] Caché de datos cliente: TanStack Query para lecturas reutilizadas en la sesión (por ejemplo, listados y detalles). `QueryClientProvider` vive en `src/app/providers.tsx`; sus valores predeterminados son `staleTime: 30s` y `gcTime: 5min`, ajustables por consulta según su tolerancia a datos desactualizados. El listado de usuarios y las consultas del portal de socios usan `staleTime: 2min` y `gcTime: 30min`; el listado conserva los resultados anteriores mientras se consulta un filtro nuevo
- [ ] Consultas TanStack: definir claves y hooks por funcionalidad, junto a la feature (por ejemplo, `src/features/admin/users/queries.ts` y `src/features/member/queries.ts`); las funciones de consulta llaman a Server Actions autorizadas, nunca a un cliente Supabase del navegador
- [ ] Portal de socios: `src/features/member/queries.ts` cachea perfil y facturas por ID de usuario; las Server Actions vuelven a validar que la sesión corresponda a un socio antes de consultar sus datos
- [ ] Claves de consulta: incluir el usuario actual, los filtros/paginación y cualquier permiso que cambie la forma de los datos; no incluir tokens ni credenciales. Limpiar la caché al cerrar sesión o cambiar de usuario y no persistir datos privados en `localStorage` o `sessionStorage`
- [ ] Mutaciones: tras una mutación exitosa, invalidar las consultas TanStack afectadas; usar además `revalidatePath` cuando se deban actualizar rutas renderizadas en el servidor
- [ ] Renderizado con caché: las páginas servidoras mantienen las comprobaciones de sesión y permisos; para evitar consultas repetidas del listado, el dato reutilizable se carga mediante la consulta cliente y no se vuelve a cargar directamente en el Server Component en cada navegación
- [ ] Listados crecientes: aplicar filtros y paginación en la base de datos; cachear páginas/consultas individuales, no descargar ni retener todo el conjunto de datos

## 5. Diseño y Estilos

- [ ] CSS: Tailwind CSS
- [ ] Componentes base: `shadcn/ui` (sobre Radix UI)
- [ ] Iconos: Lucide React
- [ ] Notificaciones: Sonner (`toast`)
- [ ] Estados de carga: `<Skeleton>` de `shadcn/ui` y archivos `loading.tsx` de Next.js

## 6. Testing e Infraestructura

- [ ] Testing unitario (opcional/lógica crítica): Vitest para esquemas Zod y servicios
- [ ] Hosting: Vercel (despliegue estándar de Next.js)