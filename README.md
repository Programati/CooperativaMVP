# Cooperativa MVP

Aplicación interna para gestionar usuarios, socios y facturas de una cooperativa. Está construida
con Next.js App Router, TypeScript, Supabase y shadcn/ui.

## Requisitos

- Node.js 22 (o una versión `>=20.9.0`). Si usas nvm, el proyecto incluye `.nvmrc`:

  ```bash
  nvm use
  ```

- pnpm `12.11.2`. Si no está instalado, usa el instalador oficial:

  ```bash
  curl -fsSL https://get.pnpm.io/install.sh | env PNPM_VERSION=12.11.2 sh -
  ```

Comprueba la instalación antes de continuar:

```bash
node --version
pnpm --version
```

Si `node` no existe, instala primero Node.js. Reinicia la terminal tras instalar pnpm si no quedó
en el `PATH`. No instales dependencias con npm o yarn: el lockfile del proyecto es
`pnpm-lock.yaml`.

## Inicio local

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Abre `http://localhost:3000`. Completa `.env.local` con las credenciales de un proyecto de
desarrollo de Supabase; nunca subas ese archivo ni una clave `SUPABASE_SERVICE_ROLE_KEY`.

Para preparar Supabase local se necesita Docker. Consulta antes
[la guía de Supabase](docs/supabase-cli.md); el flujo habitual es:

```bash
pnpm exec supabase start
pnpm exec supabase db reset
pnpm exec supabase status
```

## Comandos de calidad

| Comando | Propósito |
| --- | --- |
| `pnpm lint` | Revisa reglas de ESLint y Next.js. |
| `pnpm typecheck` | Comprueba TypeScript sin emitir archivos. |
| `pnpm test` | Ejecuta pruebas unitarias de lógica pura con el runner nativo de Node. |
| `pnpm check` | Ejecuta lint, tipos y pruebas. Úsalo antes de entregar un cambio. |
| `pnpm check:full` | Ejecuta `check` y además genera el build de producción. |
| `pnpm build` | Genera el build de producción de Next.js. |

Las pruebas unitarias actuales se concentran en lógica pura. Las Actions, la autorización y la
persistencia deben verificarse además contra una base de desarrollo o local según sus criterios de
aceptación.

## Cómo implementar una funcionalidad

1. Escribe o actualiza una historia en `docs/Historias_de_usuarios/` usando la plantilla. Debe
   tener criterios de aceptación observables.
2. Documenta cada Server Action en `docs/Contratos/` antes de codificar: entrada, salida,
   autorización, errores y efectos secundarios. Sigue la [guía de contratos](docs/Contratos/Guia_Contrato.md).
3. Si hay cambios de datos, crea una migración incremental y pruébala primero localmente. Sigue
   [la guía de Supabase](docs/supabase-cli.md); no edites migraciones ya aplicadas.
4. Implementa el schema Zod, el servicio de negocio y la Server Action. Las Actions devuelven
   `ActionResult<T>` y verifican sesión y permisos en el servidor.
5. Construye la interfaz con los componentes existentes de `src/components/ui/`. Para trabajo de
   frontend, sigue `.agents/skills/shadcn/SKILL.md`.
6. Ejecuta `pnpm check`; si cambias configuración de Next.js o comportamiento de producción,
   ejecuta también `pnpm check:full`.

La arquitectura y las convenciones vigentes están en [docs/STACK.md](docs/STACK.md), y las
instrucciones obligatorias del repositorio se encuentran en [AGENTS.md](AGENTS.md).
