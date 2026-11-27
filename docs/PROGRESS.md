# Estado del Proyecto - CooperativaMVP

## 1. Completado

- **Base de datos remota (Supabase CLI):** Migraciones actuales (`extensions_and_types`, `tables_and_constraints`, `functions_and_procedures`, `triggers`, `rls_policies`, `seed`), bucket privado `invoices` configurado, registro público cerrado y primer usuario `admin` activo. Consultar `pnpm exec supabase migration list` para verificar el estado aplicado por entorno.
- **Tipado:** `src/core/types/database.types.ts` generado desde la CLI.
- **Infraestructura base:** Variables de entorno (`env.ts`), clientes de Supabase (`client.ts`, `server.ts`, `admin.ts`) y `src/proxy.ts` implementados y refactorizados según la estructura actual.
- **Pantalla de bienvenida:** `src/app/page.tsx` y `src/app/layout.tsx` con `lang="es"` y metadata de CooperativaMVP. Con sesión y acceso, `/` redirige según rol (`/admin` o `/portal`); sin sesión o sin acceso muestra la bienvenida con botón a `/login`.
- **Convención de contratos:** `docs/Contractos/Contrato_template.md` y tipo común `ActionResult<T>` (`src/core/types/action-result.ts`). Todo contrato se define antes de escribir la Server Action.
- **Módulo de sesión (alcance: inicio y cierre):** resumen en `docs/Contractos/auth/Contrato_auth.md`; contratos y HU separados para cada operación. El servicio `getCurrentUser` y la protección de rutas quedan documentados aparte.
- **Primer acceso con contraseña temporal (dependencia del CRUD de usuarios):** HU y contrato redactados; falta implementar el destino `/cambiar-contrasena`, la marca verificada en login/layouts y el bloqueo de datos de negocio en RLS. No se incluye recuperación de contraseña.
- **Inicio de sesión (`signIn`):** contrato en `docs/Contractos/auth/Contrato_signIn.md` e implementación (`signIn.types.ts`, `signIn.service.ts`, `login.action.ts`, `login-form.tsx`, `auth.schema.ts`). Valida credenciales, `profiles.status = 'active'` y rol activo; devuelve `redirectTo` (`/admin` o `/portal`). Probado en el front con usuarios de prueba; falta registrar la verificación de todos los criterios de la HU.
- **Cierre de sesión (`signOut`):** contrato en `docs/Contractos/auth/Contrato_signOut.md` e implementación en `signOut.service.ts`, `logout.action.ts` y `logout-button.tsx`. Cierra la sesión local; falta registrar la verificación de los criterios de la HU.
- **Consulta del usuario actual y protección de rutas (`getCurrentUser`, fuera del alcance del módulo de sesión):** contrato de servicio en `docs/Contractos/auth/Contrato_getCurrentUser.md` e implementación (`currentUser.types.ts`, `getCurrentUser.service.ts` envuelto en `cache()`). Los layouts de `/admin` y `/portal` validan rol.
- **Usuarios de prueba (proyecto remoto de desarrollo):** `socio@cooperativa.test` (activo, rol `member`, socio `S-0001`) y `pendiente@cooperativa.test` (`status = 'pending'`, sin rol, para probar `FORBIDDEN`).

## 2. Estructura actual de carpetas

Está en docs/Estructura.md

## 3. Decisiones tomadas

- **Rutas privadas:** `/admin` y `/portal` (el nombre `/socio` se descartó; coincide con `PRIVATE_PATHS` del middleware).
- **Carpetas con prefijo real, sin grupos de rutas:** `src/app/admin/` y `src/app/portal/`. Un grupo `(admin)` no aporta segmento a la URL, obligaría a cambiar `PRIVATE_PATHS` y `ROLE_HOME`, y el proxy tendría que listar cada ruta privada.
- **Portal sin `[id]` en la URL:** el socio solo ve lo suyo, y eso sale de la sesión (`current_member_id()` + RLS). El `[id]` se reserva para el admin (`/admin/members/[id]`).
- **Autorización en dos capas:** el proxy solo gestiona sesión; el rol se valida en `getCurrentUser` + layouts. No se consulta perfil/rol en el proxy.
- **`getCurrentUser` en layouts:** `UNAUTHORIZED` → `/login`; `FORBIDDEN` → `/`; `INTERNAL_ERROR` → `throw`. Rol distinto al de la ruta → `redirect(ROLE_HOME[role])`. Los Server Components no cierran sesión.
- **Carpetas con prefijo real, sin grupos de rutas:** `src/app/admin/` y `src/app/portal/`. Un grupo `(admin)` no aporta segmento a la URL, obligaría a cambiar `PRIVATE_PATHS` y `ROLE_HOME`, y el proxy tendría que listar cada ruta privada.
- **Portal sin `[id]` en la URL:** el socio solo ve lo suyo, y eso sale de la sesión (`current_member_id()` + RLS). Un `[id]` obligaría a validar en cada página que coincida con el usuario actual. El `[id]` se reserva para el admin (`/admin/members/[id]`).
- **Autorización en dos capas:** el proxy solo gestiona sesión (`getUser()` y redirecciones a `/login` y `/`); el rol se valida en `getCurrentUser` + layouts. No se consulta perfil/rol en el proxy (2 consultas extra por request).
- **Acceso por rol, no por permisos:** `admin` → `/admin`, `member` → `/portal` (si tiene ambos, gana `admin`). Solo roles con `is_active`.
- **Cuenta no activa:** con credenciales válidas pero `profiles.status ≠ 'active'` o sin rol activo, el login devuelve `FORBIDDEN` y cierra la sesión (`signOut({ scope: "local" })`, para no cerrar las demás sesiones del usuario).
- **`getCurrentUser` en layouts:** `UNAUTHORIZED` → `/login`; `FORBIDDEN` → `/`; `INTERNAL_ERROR` → `throw` (error boundary). Rol distinto al de la ruta → `redirect(ROLE_HOME[role])`. Los Server Components no pueden escribir cookies, por lo que no cierran sesión.
- **Éxito del login:** la Action devuelve `ActionResult<SignInData>` con `redirectTo`; el cliente navega y ejecuta `router.refresh()` (la Action no usa `redirect()`).
- **Orden de validación:** action pública → Zod primero, luego el servicio. Action autenticada → sesión/permiso primero (`UNAUTHORIZED` / `FORBIDDEN`) y después Zod.
- **Usuarios de prueba:** se crean con la API de Admin (`auth.admin.createUser` con `name` y `last_name` en `user_metadata`) y SQL para activar/asignar rol. No desde Table Editor ni con `INSERT` en `auth.users`.
- **Mensajes de interfaz** en tuteo, como el schema actual.

## 4. Próximos pasos (Orden de implementación)

1. **Módulo Admin - Socios:** ...
2. **Módulo Admin - Facturas:** ...
3. **Portal Socio:** ...

## 5. Pendientes menores

- Alinear nombres de `signIn` con el template (`login.action.ts` exporta `signInAction`; schema en `auth.schema.ts`), si se desea.
- `ROLE_PRIORITY` está duplicado en `signIn.service.ts` y `getCurrentUser.service.ts`. Moverlo a `signIn.types.ts` e importarlo en ambos.
- `scripts/create-test-users.mjs` fue un script puntual: no versionarlo y borrarlo cuando ya no haga falta.
- `ROLE_PRIORITY` está duplicado en `signIn.service.ts` y `getCurrentUser.service.ts`. Moverlo a `signIn.types.ts` e importarlo en ambos.
