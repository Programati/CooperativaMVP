# signIn — Iniciar sesión

| Campo           | Valor                                                          |
| --------------- | -------------------------------------------------------------- |
| Action          | `src/actions/auth/login.action.ts` (`signInAction`)            |
| Schema          | `src/core/schemas/auth/auth.schema.ts` (`signInSchema`)        |
| Servicio        | `src/core/services/auth/signIn.service.ts`                     |
| Permiso         | Público; permite acceso normal a cuentas activas y acceso limitado al cambio de contraseña a cuentas `pending` con cambio obligatorio |
| Transporte      | Server Action; no existe un Route Handler equivalente         |

## Uso desde el front

| Import            | Ruta                                   | Para qué                                                                                     |
| ----------------- | -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `signInAction`    | `src/actions/auth/login.action.ts`     | Ejecuta el login                                                                             |
| `ActionResult<T>` | `src/core/types/action-result.ts`      | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `SignInData`      | `src/core/types/auth/signIn.types.ts`  | Tipo de `data` en el caso de éxito (`redirectTo`, `welcomeName`)                             |
| `SignInInput`     | `src/core/schemas/auth/auth.schema.ts` | Tipo del input del formulario (solo el tipo)                                                 |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio es del
back y no se importa en componentes cliente.

```tsx
import { toast } from "sonner";

const result = await signInAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data: SignInData
toast.success(`¡Bienvenido, ${result.data.welcomeName}!`);
router.push(result.data.redirectTo); // "/cambiar-contrasena", "/admin" o "/portal"
router.refresh();
```

## Input

| Campo      | Tipo     | Reglas                                | Requerido |
| ---------- | -------- | ------------------------------------- | --------- |
| `email`    | `string` | Se recorta (`trim`) y debe ser válido | Sí        |
| `password` | `string` | No puede estar vacío                  | Sí        |

```json
{ "email": "socio@cooperativa.test", "password": "contraseña-secreta" }
```

## Destino según rol

El servicio primero comprueba perfil y rol activo. Si `profiles.must_change_password = true`, devuelve el destino obligatorio de cambio; solo después de completar ese paso se navega al área según rol. Si tiene ambos roles, `admin` tiene prioridad.

| Rol (`roles.code`) | `redirectTo` |
| ------------------ | ------------ |
| `admin`            | `/admin`     |
| `member`           | `/portal`    |

Si la marca de cambio obligatorio es `true`, `redirectTo` es `/cambiar-contrasena`, independientemente del rol. La cuenta debe tener estado `active`, o `pending` con cambio obligatorio, y al menos un rol activo. Un perfil `pending` no puede acceder a las áreas protegidas ni a datos de negocio.

El acceso se define por **rol**, no por permisos (`member` no tiene permisos en el catálogo).

## Éxito

`ActionResult<SignInData>`, con `SignInData = { redirectTo: "/cambiar-contrasena" | "/admin" | "/portal"; welcomeName: string }`

```json
{ "ok": true, "data": { "redirectTo": "/cambiar-contrasena", "welcomeName": "Ana" }, "message": "Sesión iniciada" }
```

## Errores

| code               | Cuándo                                                                                      | message                                              |
| ------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `VALIDATION_ERROR` | Falla `signInSchema`                                                                        | Datos inválidos                                      |
| `UNAUTHORIZED`     | Supabase rechaza las credenciales o la cuenta está bloqueada (`ban_duration`)               | Correo o contraseña incorrectos                      |
| `FORBIDDEN`        | Credenciales válidas, pero el perfil no está `active` ni está `pending` con cambio obligatorio, o no tiene rol activo (`admin`/`member`) | Tu cuenta no tiene acceso. Contacta al administrador |
| `INTERNAL_ERROR`   | Falla inesperada de Supabase, de las lecturas de perfil/rol o del sistema                    | Error inesperado. Inténtalo de nuevo                 |

Las Actions devuelven estos códigos dentro de `ActionResult`; no devuelven códigos HTTP. El mensaje genérico de `src/core/errors/action-error-messages.ts` se sobrescribe para `UNAUTHORIZED` y `FORBIDDEN` en este contexto.

`VALIDATION_ERROR` incluye `fieldErrors` (ej. `{ "email": ["Ingresa un correo válido"] }`).
`UNAUTHORIZED` usa un mensaje genérico a propósito: no revela si el correo existe ni si la cuenta
fue bloqueada. `FORBIDDEN` solo se devuelve con credenciales correctas.

```json
{
  "ok": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Tu cuenta no tiene acceso. Contacta al administrador"
  }
}
```

## Validación por capa

Orden: **Zod → Servicio**. Al ser una action pública no hay sesión previa que consultar;
`signInWithPassword` es lo que la crea.

- **Zod en la Action:** email recortado con formato válido y contraseña no vacía.
- **Mensajes:** `VALIDATION_ERROR` e `INTERNAL_ERROR` usan `ERROR_MESSAGES` de `src/core/errors/action-error-messages.ts`; `UNAUTHORIZED` y `FORBIDDEN` usan mensajes específicos de login.
- **Servicio:**
  1. `auth.signInWithPassword`: error de Auth `invalid_credentials` o `user_banned` → `UNAUTHORIZED`; cualquier otra falla → `INTERNAL_ERROR`.
  2. Lee `profiles.status` y `must_change_password` del propio usuario. Permite `active`, o `pending` únicamente cuando el cambio obligatorio está activo; de otro modo → `FORBIDDEN`.
  3. Lee los roles activos del usuario y resuelve `redirectTo`. Sin rol `admin` ni `member` → `FORBIDDEN`.
  4. Si el perfil está `pending` con cambio obligatorio, o si cualquier perfil tiene `must_change_password = true`, devuelve `/cambiar-contrasena`; si no, resuelve el destino por rol. El nombre se devuelve como `welcomeName` para el toast de bienvenida.
  5. Si falla el paso 2, 3 o 4 (`FORBIDDEN` o `INTERNAL_ERROR`), ejecuta `auth.signOut({ scope: "local" })` para no dejar sesión abierta sin cerrar las demás sesiones del usuario.
- **Base de datos (RLS):** lecturas con el cliente autenticado. `profiles_select_own` permite leer el
  propio perfil con cualquier estado; las políticas de roles permiten la lectura mínima de roles
  propios durante el cambio obligatorio aunque el perfil esté `pending`. El acceso a datos de negocio
  sigue exigiendo perfil activo sin cambio pendiente.

> Regla para actions autenticadas: primero sesión/permiso (`UNAUTHORIZED` / `FORBIDDEN`) y después Zod.

## Efectos secundarios

- Supabase Auth crea o actualiza las cookies de sesión mediante `@supabase/ssr` (cliente `server.ts`).
- Con `FORBIDDEN` o `INTERNAL_ERROR` posterior al login, la sesión se cierra (`signOut`).
- El cliente anuncia el inicio de sesión con un toast de bienvenida, navega a `redirectTo` y ejecuta `router.refresh()`.
- No usa `createAdminClient()`.
- `/` (con `getCurrentUser`) repite la misma validación como respaldo, por ejemplo
  cuando un usuario con sesión entra a `/login` y el proxy lo manda a `/`.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant Supabase as Supabase Auth + Postgres
  Front->>Action: signInAction(input)
  Action->>Zod: signInSchema.safeParse(input)
  Zod-->>Action: data | fieldErrors
  alt input inválido
    Action-->>Front: ActionResult<VALIDATION_ERROR>
  else input válido
    Action->>Service: signIn(data)
    Service->>Supabase: auth.signInWithPassword(email, password)
    alt credenciales inválidas o cuenta bloqueada
      Supabase-->>Service: invalid_credentials | user_banned
      Service-->>Action: UNAUTHORIZED
    else error inesperado de Auth o usuario ausente
      Supabase-->>Service: otro error | sin usuario
      Service-->>Action: INTERNAL_ERROR
    else autenticación correcta
      Supabase-->>Service: usuario + sesión
      Service->>Supabase: SELECT profiles.status, must_change_password WHERE id = user.id
      Note over Supabase: profiles_select permite leer el perfil propio aunque esté pending o inactive.
      alt falla la lectura del perfil
        Supabase-->>Service: error
        Service->>Supabase: auth.signOut({ scope: "local" })
        Service-->>Action: INTERNAL_ERROR
      else perfil ausente o status no permitido
        Supabase-->>Service: perfil null | status no activo
        Service->>Supabase: auth.signOut({ scope: "local" })
        Service-->>Action: FORBIDDEN
      else perfil activo o pendiente con cambio requerido
        Supabase-->>Service: status permitido
        Service->>Supabase: SELECT user_roles JOIN roles (code, is_active)
        Note over Supabase: RLS permite leer roles propios durante el cambio requerido; el acceso a negocio sigue bloqueado.
        alt falla la lectura de roles
          Supabase-->>Service: error
          Service->>Supabase: auth.signOut({ scope: "local" })
          Service-->>Action: INTERNAL_ERROR
        else sin rol activo admin o member
          Supabase-->>Service: lista vacía o sin rol aplicable
          Service->>Supabase: auth.signOut({ scope: "local" })
          Service-->>Action: FORBIDDEN
        else rol activo encontrado
          Supabase-->>Service: roles activos
          Service-->>Action: SignInData { redirectTo, welcomeName }
        end
      end
    end
    Action-->>Front: ActionResult<SignInData>
    opt result.ok
      Front->>Front: toast.success(welcomeName)
      Front->>Front: router.push(redirectTo) + router.refresh()
    end
  end
```

## Estado de implementación

- **Implementado y probado en el front:**
  - `src/core/types/auth/signIn.types.ts`: `ROLE_HOME`, `RoleCode` y `SignInData` (`redirectTo`, `welcomeName`).
  - `signIn.service.ts`: login, verificación de `status`, resolución de rol y `redirectTo`, y lectura del nombre de bienvenida desde el perfil; permite únicamente la sesión limitada de perfiles `pending` con cambio obligatorio y ejecuta `signOut` local ante `FORBIDDEN` o falla.
  - `login.action.ts`: devuelve `ActionResult<SignInData>`, sin `redirect`.
  - `login-form.tsx`: muestra errores junto a los campos o en un aviso del formulario y, al ingresar, anuncia la bienvenida antes de navegar a `result.data.redirectTo` con `router.refresh()`.
- La ruta `/cambiar-contrasena` forma parte de `SignInData` para permitir que la cuenta complete el cambio obligatorio antes de acceder al área según su rol.
- La protección de `/admin` y `/portal`, incluida la redirección obligatoria si `must_change_password` es `true`, se documenta en [`Contrato_getCurrentUser.md`](./Contrato_getCurrentUser.md).
