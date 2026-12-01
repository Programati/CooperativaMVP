# Servicio getCurrentUser — Obtener usuario actual

| Campo      | Valor                                                                   |
| ---------- | ----------------------------------------------------------------------- |
| Tipo       | Servicio de lectura; no es una Server Action                            |
| Schema     | No aplica (no recibe input)                                             |
| Servicio   | `src/core/services/auth/getCurrentUser.service.ts` (`getCurrentUser`)   |
| Permiso    | Cualquier usuario con sesión; solo devuelve datos de cuentas con acceso |
| Transporte | Se invoca desde Server Components; no existe un Route Handler           |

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
  mustChangePassword: boolean;
};
```

`status` no se incluye en `CurrentUser`; el servicio solo devuelve perfiles `active`, o `pending` mientras exista un cambio obligatorio de contraseña y un rol activo. `mustChangePassword` proviene de `profiles.must_change_password`.

## Errores

El servicio devuelve `{ ok: false, code }` (sin `message`; no es una Action).

| code             | Cuándo                                                              | Qué hace quien llama                                     |
| ---------------- | ------------------------------------------------------------------- | -------------------------------------------------------- |
| `UNAUTHORIZED`   | No hay sesión válida (`auth.getUser()` falla o no devuelve usuario) | Layouts → `redirect("/login")`; `/` → muestra bienvenida |
| `FORBIDDEN`      | Hay sesión, pero el perfil no está habilitado para acceder ni cambiar contraseña, o no tiene rol activo | Layouts → `redirect("/")`; `/` → muestra bienvenida |
| `INTERNAL_ERROR` | Falla inesperada al leer perfil o roles                             | `throw` (lo captura el error boundary de Next.js)        |

## Validación por capa

- **Servicio:**
  1. `auth.getUser()` (valida el token con Supabase; no usar `getSession()`). Error de sesión ausente → `UNAUTHORIZED`; otra falla → `INTERNAL_ERROR`.
  2. Lee `profiles` (`name`, `last_name`, `status`, `must_change_password`) del propio usuario. Acepta `active`, o `pending` solo con cambio obligatorio; cualquier otro estado → `FORBIDDEN`.
  3. Lee `user_roles → roles(code, is_active)` y resuelve el rol con `ROLE_PRIORITY`. Sin `admin` ni `member` activo → `FORBIDDEN`.
  4. Devuelve `mustChangePassword` desde `profiles.must_change_password`; la marca solo habilita la ruta de cambio temporal y no concede acceso a datos de negocio.
- **Base de datos (RLS):** lecturas con el cliente autenticado (mismas políticas que `signIn`).
- **Caché:** envuelto en `cache()` de React para que layout y página compartan una sola consulta por request.

## Autorización en los layouts

| Ruta                  | Regla                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `/admin`              | Si `mustChangePassword`, redirigir a `/cambiar-contrasena`; si no, exigir `admin`.                                     |
| `/portal`             | Si `mustChangePassword`, redirigir a `/cambiar-contrasena`; si no, exigir `member`.                                    |
| `/cambiar-contrasena` | Permitir solo con sesión, perfil `pending` o `active` y `mustChangePassword = true`; si ya se cambió, redirigir a `ROLE_HOME[role]`. |
| `/`                   | Si `mustChangePassword`, redirigir a `/cambiar-contrasena`; en otro caso, conservar el comportamiento actual por rol.  |

El orden importa: la marca de cambio obligatorio se procesa antes de la redirección por rol. La ruta de cambio debe quedar fuera del guard que la redirige a sí misma.

## Efectos secundarios

- Solo lectura. No modifica datos.
- No cierra sesión (los Server Components no pueden escribir cookies). Una sesión sin acceso queda abierta hasta que el usuario cierre sesión (contrato [`Contrato_signOut.md`](./Contrato_signOut.md)).
- No usa `createAdminClient()`.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Service
  participant Supabase as Supabase Auth + Postgres
  Front->>Service: getCurrentUser()
  Service->>Supabase: auth.getUser() (valida el token)
  alt sin usuario o token inválido
    Supabase-->>Service: error de autenticación | usuario ausente
    alt error transitorio o status >= 500
      Service-->>Front: INTERNAL_ERROR
    else sesión no válida
      Service-->>Front: UNAUTHORIZED
    end
  else usuario verificado
    Supabase-->>Service: usuario autenticado
    Service->>Supabase: SELECT profiles (name, last_name, status, must_change_password)
    Note over Supabase: profiles_select permite al usuario leer su propio perfil sin filtrar por status.
    alt falla la lectura del perfil
      Supabase-->>Service: error
      Service-->>Front: INTERNAL_ERROR
    else perfil ausente o status no permitido
      Supabase-->>Service: perfil null | status no activo
      Service-->>Front: FORBIDDEN
    else perfil activo o pendiente con cambio requerido
      Supabase-->>Service: perfil autorizado para acceso o cambio obligatorio
      Service->>Supabase: SELECT user_roles JOIN roles (code, is_active)
      Note over Supabase: RLS permite la lectura mínima de roles propios durante el cambio; el acceso a negocio sigue bloqueado.
      alt falla la lectura de roles
        Supabase-->>Service: error
        Service-->>Front: INTERNAL_ERROR
      else no hay rol activo admin o member
        Supabase-->>Service: lista vacía o sin rol aplicable
        Service-->>Front: FORBIDDEN
      else rol activo encontrado
        Supabase-->>Service: rol activo (admin tiene prioridad)
        Service-->>Front: CurrentUser (id, email, name, lastName, role)
      end
    end
  end
```

## Estado de implementación

- **Implementado:**
  - `src/core/types/auth/currentUser.types.ts`: `CurrentUser`.
  - `src/core/services/auth/getCurrentUser.service.ts`: sesión, perfil activo o pendiente con cambio obligatorio, rol y `cache()`.
  - `src/app/page.tsx`: redirige según rol si hay sesión y acceso.
  - `src/app/admin/layout.tsx` y `src/app/portal/layout.tsx`: validan sesión y rol.
  - `src/app/admin/page.tsx` y `src/app/portal/page.tsx`: páginas base.
- **Pendiente:** probar socio, admin, sin sesión, perfil inactivo y cuenta pendiente durante el cambio obligatorio.
