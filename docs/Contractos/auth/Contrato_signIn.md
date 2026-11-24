# signIn — Iniciar sesión

| Campo           | Valor                                                          |
| --------------- | -------------------------------------------------------------- |
| Action          | `src/actions/auth/login.action.ts` (`signInAction`)            |
| Schema          | `src/core/schemas/auth/auth.schema.ts` (`signInSchema`)        |
| Servicio        | `src/core/services/auth/signIn.service.ts`                     |
| Permiso         | Público; solo permite iniciar sesión a cuentas activas con rol |
| Transporte      | Server Action; no existe un Route Handler equivalente         |

## Uso desde el front

| Import            | Ruta                                   | Para qué                                                                                     |
| ----------------- | -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `signInAction`    | `src/actions/auth/login.action.ts`     | Ejecuta el login                                                                             |
| `ActionResult<T>` | `src/core/types/action-result.ts`      | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `SignInData`      | `src/core/types/auth/signIn.types.ts`  | Tipo de `data` en el caso de éxito (`redirectTo`)                                            |
| `SignInInput`     | `src/core/schemas/auth/auth.schema.ts` | Tipo del input del formulario (solo el tipo)                                                 |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio es del
back y no se importa en componentes cliente.

```tsx
const result = await signInAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data: SignInData
router.push(result.data.redirectTo); // "/admin" o "/portal", ya validado en el servidor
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

El servicio lee el rol del usuario (`user_roles` → `roles.code`, solo roles con `is_active`) y
resuelve el destino. Si tiene ambos roles, `admin` tiene prioridad.

| Rol (`roles.code`) | `redirectTo` |
| ------------------ | ------------ |
| `admin`            | `/admin`     |
| `member`           | `/portal`    |

El acceso se define por **rol**, no por permisos (`member` no tiene permisos en el catálogo).

## Éxito

`ActionResult<SignInData>`, con `SignInData = { redirectTo: "/admin" | "/portal" }`

```json
{ "ok": true, "data": { "redirectTo": "/admin" }, "message": "Sesión iniciada" }
```

## Errores

| code               | Cuándo                                                                                      | message                                              |
| ------------------ | ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `VALIDATION_ERROR` | Falla `signInSchema`                                                                        | Datos inválidos                                      |
| `UNAUTHORIZED`     | Supabase rechaza las credenciales o la cuenta está bloqueada (`ban_duration`)               | Correo o contraseña incorrectos                      |
| `FORBIDDEN`        | Credenciales válidas, pero `profiles.status ≠ 'active'` o sin rol activo (`admin`/`member`) | Tu cuenta no tiene acceso. Contacta al administrador |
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
  2. Lee `profiles.status` del propio usuario. Si no es `active` → `FORBIDDEN`.
  3. Lee los roles activos del usuario y resuelve `redirectTo`. Sin rol `admin` ni `member` → `FORBIDDEN`.
  4. Si falla el paso 2 o 3 (`FORBIDDEN` o `INTERNAL_ERROR`), ejecuta `auth.signOut({ scope: "local" })` para no dejar sesión abierta sin cerrar las demás sesiones del usuario.
- **Base de datos (RLS):** lecturas con el cliente autenticado. `profiles_select_own` permite leer el
  propio perfil con cualquier estado; `user_roles_select_own` y `roles_select_assigned` exigen
  cuenta activa, por eso el `status` se verifica antes de leer los roles.

> Regla para actions autenticadas: primero sesión/permiso (`UNAUTHORIZED` / `FORBIDDEN`) y después Zod.

## Efectos secundarios

- Supabase Auth crea o actualiza las cookies de sesión mediante `@supabase/ssr` (cliente `server.ts`).
- Con `FORBIDDEN` o `INTERNAL_ERROR` posterior al login, la sesión se cierra (`signOut`).
- El cliente navega a `redirectTo` y ejecuta `router.refresh()`.
- No usa `createAdminClient()`.
- `/` (con `getCurrentUser`) repite la misma validación como respaldo, por ejemplo
  cuando un usuario con sesión entra a `/login` y el proxy lo manda a `/`.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod
  participant Service
  participant Supabase
  Front->>Action: signInAction(input)
  Action->>Zod: signInSchema.safeParse(input)
  Zod-->>Front: VALIDATION_ERROR + fieldErrors (si falla)
  Action->>Service: signIn(data)
  Service->>Supabase: auth.signInWithPassword()
  Supabase-->>Service: sesión | error
  Service-->>Front: UNAUTHORIZED / INTERNAL_ERROR (si falla)
  Service->>Supabase: leer profiles.status
  Service->>Supabase: leer user_roles → roles.code (roles activos)
  Service-->>Service: signOut() si status ≠ active o sin rol
  Service-->>Action: redirectTo | FORBIDDEN | INTERNAL_ERROR
  Action-->>Front: ActionResult<SignInData>
  Front->>Front: router.push(redirectTo) + router.refresh()
```

## Estado de implementación

- **Implementado y probado en el front:**
  - `src/core/types/auth/signIn.types.ts`: `ROLE_HOME`, `RoleCode` y `SignInData`.
  - `signIn.service.ts`: login, verificación de `status`, resolución de rol y `redirectTo`, con `signOut` local ante `FORBIDDEN` o falla.
  - `login.action.ts`: devuelve `ActionResult<SignInData>`, sin `redirect`.
  - `login-form.tsx`: muestra `result.error.message` y navega a `result.data.redirectTo` con `router.refresh()`.
- **Fuera de alcance de este contrato:** la protección de `/admin` y `/portal` por rol, que está en [`Contrato_getCurrentUser.md`](./Contrato_getCurrentUser.md).
