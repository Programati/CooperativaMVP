# Stack tecnológico — Cooperativa MVP

Este documento registra las tecnologías declaradas y usadas actualmente en el repositorio, junto
con las convenciones arquitectónicas del proyecto. `package.json`, los archivos de configuración y
el código son la fuente de verdad si este inventario queda desactualizado.

Mantén el alcance del MVP simple. Antes de agregar una dependencia o una capa de abstracción,
confirma que resuelve una necesidad que el stack existente no cubre.

## Entorno y herramientas

- Gestor de paquetes: `pnpm` (`packageManager` fija `pnpm@12.11.2`). Node debe ser `>=20.9.0`;
  `.nvmrc` selecciona Node 22. El README documenta el instalador oficial de pnpm.
- Lenguaje: TypeScript (`strict`, `erasableSyntaxOnly`). No uses `enum` ni `namespace`; usa objetos
  `as const` y tipos derivados cuando se necesiten valores enumerados.
- Calidad de código: ESLint 9 con `eslint-config-next` y TypeScript ESLint de Next.js.
- Otras herramientas declaradas para desarrollo: shadcn CLI (`shadcn`), tipos de Node.js/React y
  `@tanstack/eslint-plugin-query`. Este último está en `package.json`, pero no está conectado en
  `eslint.config.mjs` actualmente.
- Supabase CLI: dependencia de desarrollo `supabase` versión `3.4.0`; su uso y el manejo de
  migraciones se describen en [supabase-cli.md](./supabase-cli.md).
- Scripts disponibles en `package.json`: `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm check` y `pnpm check:full`. Prettier no está declarado como
  dependencia.

## Aplicación web

- Next.js `16.4.6`, App Router, React y React DOM `19.3.0`.
- Next.js usa Server Components para las páginas y lecturas iniciales; usa Server Actions para las
  mutaciones y operaciones del servidor. La lógica de negocio vive en `src/core/services/`.

### Organización de flujos

- Los servicios de aplicación coordinan el caso de uso y delegan responsabilidades con lógica
  propia —por ejemplo, validación específica, provisión, reconciliación o compensación— en helpers
  enfocados. En formularios complejos, el componente principal coordina el estado y el envío; los
  campos y procesos independientes, como la búsqueda o extracción de archivos, pueden vivir en
  componentes o hooks separados.
- Esta separación se usa cuando hace más claro el flujo o permite entender y probar una tarea por
  separado; **no es una regla de crear un archivo por función ni de reducir líneas por sí mismo**.
  Mantenerlo junto es preferible cuando extraerlo no aporta claridad.
- Ejemplos actuales: `src/core/services/users/createUser.service.ts` coordina `validateRole`,
  `checkMemberConflicts`, `createAuthUser`, `provisionUser`, `reconcileProvisionState` y
  `compensateAuthUser`; `src/features/admin/components/create-invoice-form.tsx` coordina el estado
  del formulario, `MemberSearchField`, `MemberSearchResults`, `InvoiceFields` y `FileUploadField`
  presentan sus campos, y `src/features/admin/invoices/hooks/usePdfExtraction.ts` gestiona
  extracción y verificación del PDF. Los contratos documentan el comportamiento observable; esta
  guía explica la organización interna y sus motivos.
- Next.js `next/font/google` carga la tipografía Geist. `next-themes` conecta el tema de interfaz.
- Alias de TypeScript: `@/*` apunta a `src/*`.
- Despliegue configurado para Vercel en `vercel.json` (`framework: nextjs`).

## Interfaz y estilos

- Tailwind CSS `4.3.3`, integrado con `@tailwindcss/turbopack` y `tw-animate-css`.
- Componentes: shadcn/ui, estilo `base-lyra`, con primitivas **Base UI** (`@base-ui/react`). El
  proyecto no usa Radix UI como capa de primitivas.
- La CLI `shadcn` está disponible para consultar, agregar y mantener componentes; no es una
  biblioteca de componentes en tiempo de ejecución.
- Iconos: `@phosphor-icons/react` (configurado en `components.json`); no uses Lucide salvo que el
  stack se cambie explícitamente.
- Variantes de componentes: `class-variance-authority`; combinación de clases con `cn` y el alias
  `cn` del paquete instalado.
- Notificaciones: Sonner (`sonner`), integrado con `next-themes`.
- Componentes y configuración shadcn: `src/components/ui/`, `components.json` y
  `.agents/skills/shadcn/SKILL.md`.

## Datos, autenticación y seguridad

- Backend: Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL y Supabase Auth.
- Definición de esquema y cambios versionados: `supabase/migrations/`; los tipos TypeScript de la
  base se guardan en `src/core/types/database.types.ts`.
- Las lecturas protegidas se hacen en servidor con el cliente de sesión. Los componentes cliente no
  consultan Supabase directamente.
- RLS y permisos en base de datos son parte de la autorización. La caché cliente no es fuente de
  verdad para sesión, rol ni permisos; vuelve a validar el acceso en cada operación del servidor.
- Las consultas administrativas se autorizan con permisos (`modulo.accion`); los socios acceden a
  sus propios datos mediante políticas de propiedad.
- `SUPABASE_SERVICE_ROLE_KEY` es solo de servidor y nunca debe llevar prefijo `NEXT_PUBLIC_`. El
  cliente administrativo vive en `src/lib/supabase/admin.ts` y se reserva para operaciones
  administrativas de Supabase Auth. La validación de entorno está en `src/lib/env.ts`.
- Los PDF de facturas se guardan en el bucket privado `invoices`. Las descargas usan URLs firmadas
  temporales; no expongas rutas públicas permanentes.
- Revisa la [guía de Supabase CLI y base de datos](./supabase-cli.md) antes de cambiar o aplicar
  migraciones.

## Validación y estado de cliente

- Zod valida entradas de formularios y Server Actions; la validación del servidor es obligatoria,
  aunque exista validación de ayuda en el cliente.
- TanStack Query (`@tanstack/react-query`) gestiona datos reutilizables del cliente. Las claves y
  hooks se definen junto a cada feature y las consultas llaman Server Actions autorizadas.
- `QueryClientProvider` está en `src/app/providers.tsx`; `@tanstack/react-query-devtools` provee
  herramientas de desarrollo.
- Incluye el ID del usuario y los filtros relevantes en las claves de consultas privadas. Limpia
  la caché al cerrar sesión o cambiar de usuario; no persistas datos privados en almacenamiento web.
- Tras una mutación exitosa, invalida las consultas afectadas; usa `revalidatePath` cuando también
  deban actualizarse rutas renderizadas en servidor.
- En conjuntos de datos que puedan crecer, filtra y pagina en la base de datos; no descargues todo
  el conjunto para filtrarlo en el navegador.

## PDF y pruebas

- Extracción de texto PDF: `pdf-parse` (`pdf-parse/worker`), usada en servicios del servidor.
- Las pruebas unitarias de lógica pura usan el runner nativo `node:test`, compiladas mediante
  `tsconfig.test.json` a `.test-dist/`. No agrega una dependencia de test adicional.
- `pnpm check` ejecuta lint, tipos y pruebas; `pnpm check:full` agrega el build de producción.
- No hay aún pruebas de navegador o de integración contra Supabase. Verifica las Actions protegidas
  contra una base de desarrollo o local usando los criterios de aceptación de su HU.
