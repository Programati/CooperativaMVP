# Servicio getCurrentUser — Obtener usuario actual

| Campo           | Valor                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| Tipo            | Servicio de lectura; no es una Server Action                            |
| Schema          | No aplica (no recibe input)                                             |
| Servicio        | `src/core/services/auth/getCurrentUser.service.ts` (`getCurrentUser`)   |
| Permiso         | Cualquier usuario con sesión; solo devuelve datos de cuentas con acceso |
| Transporte      | Se invoca desde Server Components; no existe un Route Handler           |

## Uso desde el front

Solo desde Server Components y layouts (`/`, `/admin/layout.tsx`, `/portal/layout.tsx`).
No se importa en componentes cliente ni se llama desde Actions de login.

| Import           | Ruta                                               | Para qué                           |
| ---------------- | -------------------------------------------------- | ---------------------------------- |
| `getCurrentUser` | `src/core/services/auth/getCurrentUser.service.ts` | Obtiene el usuario actual          |
| `CurrentUser`    | `src/core/types/auth/currentUser.types.ts`         | Tipo de `data` en el caso de éxito |
| `ROLE_HOME`      | `src/core/types/auth/signIn.types.ts`              | Destino de cada rol                |

```tsx
const result = await getCurrentUser();

if (!result.ok) {
  // result.code: "UNAUTHORIZED" | "FORBIDDEN" | "INTERNAL_ERROR"
}

// result.data: CurrentUser
```

## Input

Ninguno. La identidad sale de las cookies de sesión (`@supabase/ssr`, cliente `server.ts`).

## Éxito

`{ ok: true, data: CurrentUser }`

```ts
type CurrentUser = {
  id: string;
  email: string;
  name: string;
  lastName: string;
  role: RoleCode; // "admin" | "member" (admin gana si tiene ambos)
};
```

`status` no se incluye: solo se devuelve con `profiles.status = 'active'`.

## Errores

El servicio devuelve `{ ok: false, code }` (sin `message`; no es una Action).

| code             | Cuándo                                                              | Qué hace quien llama                                     |
| ---------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| `UNAUTHORIZED`   | No hay sesión válida (`auth.getUser()` falla o no devuelve usuario) | Layouts → `redirect("/login")`; `/` → muestra bienvenida |
| `FORBIDDEN`      | Hay sesión, pero `profiles.status ≠ 'active'` o sin rol activo      | Layouts → `redirect("/")`; `/` → muestra bienvenida      |
| `INTERNAL_ERROR` | Falla inesperada al leer perfil o roles                             | `throw` (lo captura el error boundary de Next.js)        |

## Validación por capa

- **Servicio:**
  1. `auth.getUser()` (valida el token con Supabase; no usar `getSession()`). Error de sesión ausente → `UNAUTHORIZED`; otra falla → `INTERNAL_ERROR`.
  2. Lee `profiles` (`name`, `last_name`, `status`) del propio usuario. Si `status ≠ 'active'` → `FORBIDDEN`.
  3. Lee `user_roles → roles(code, is_active)` y resuelve el rol con `ROLE_PRIORITY`. Sin `admin` ni `member` activo → `FORBIDDEN`.
- **Base de datos (RLS):** lecturas con el cliente autenticado (mismas políticas que `signIn`).
- **Caché:** envuelto en `cache()` de React para que layout y página compartan una sola consulta por request.

## Autorización en los layouts

| Ruta      | Rol requerido | Rol distinto                                           |
| --------- | ------------- | ------------------------------------------------------ |
| `/admin`  | `admin`       | `redirect(ROLE_HOME[role])` (ej. `member` → `/portal`) |
| `/portal` | `member`      | `redirect(ROLE_HOME[role])` (ej. `admin` → `/admin`)   |

## Efectos secundarios

- Solo lectura. No modifica datos.
- No cierra sesión (los Server Components no pueden escribir cookies). Una sesión sin acceso queda abierta hasta que el usuario cierre sesión (contrato [`Contrato_signOut.md`](./Contrato_signOut.md)).
- No usa `createAdminClient()`.

## Flujo

```mermaid
sequenceDiagram
  participant Page as Layout / Page
  participant Service
  participant Supabase
  Page->>Service: getCurrentUser()
  Service->>Supabase: auth.getUser()
  Service-->>Page: UNAUTHORIZED / INTERNAL_ERROR (si falla)
  Service->>Supabase: leer profiles (name, last_name, status)
  Service-->>Page: FORBIDDEN (si status ≠ active)
  Service->>Supabase: leer user_roles → roles (activos)
  Service-->>Page: FORBIDDEN (sin rol) | CurrentUser
```

## Estado de implementación

- **Implementado:**
  - `src/core/types/auth/currentUser.types.ts`: `CurrentUser`.
  - `src/core/services/auth/getCurrentUser.service.ts`: sesión, `status`, rol y `cache()`.
  - `src/app/page.tsx`: redirige según rol si hay sesión y acceso.
  - `src/app/admin/layout.tsx` y `src/app/portal/layout.tsx`: validan sesión y rol.
  - `src/app/admin/page.tsx` y `src/app/portal/page.tsx`: páginas base.
- **Pendiente:** prueba de los 3 escenarios (socio, admin, sin sesión).
