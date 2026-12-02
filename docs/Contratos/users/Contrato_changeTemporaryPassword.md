# changeTemporaryPassword — Cambiar contraseña temporal en el primer acceso

| Campo      | Valor                                                                                   |
| ---------- | --------------------------------------------------------------------------------------- |
| HU         | [`HU-AUTH-003`](../../Historias_de_usuarios/auth/HU_cambiar_contrasena_temporal.md)     |
| Action     | `src/actions/auth/changeTemporaryPassword.action.ts` (`changeTemporaryPasswordAction`)  |
| Schema     | `src/core/schemas/auth/changeTemporaryPassword.schema.ts` (`changeTemporaryPasswordSchema`) |
| Servicio   | `src/core/services/auth/changeTemporaryPassword.service.ts`                             |
| Permiso    | Usuario autenticado, con perfil `pending` o `active` y cambio obligatorio pendiente; solo su propia cuenta |
| Transporte | Server Action; no existe un Route Handler equivalente                                   |

## Uso desde el front

| Import                          | Ruta                                                        | Para qué                                                                                     |
| ------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `changeTemporaryPasswordAction` | `src/actions/auth/changeTemporaryPassword.action.ts`        | Define la contraseña propia                                                                  |
| `ActionResult<T>`               | `src/core/types/action-result.ts`                           | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `ChangeTemporaryPasswordData`   | `src/core/types/auth/changeTemporaryPassword.types.ts`     | Tipo de `data` en el caso de éxito (`redirectTo`)                                            |
| `ChangeTemporaryPasswordInput`  | `src/core/schemas/auth/changeTemporaryPassword.schema.ts`   | Tipo del input del formulario (solo el tipo)                                                 |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio y el schema son del back.

```tsx
const result = await changeTemporaryPasswordAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

router.push(result.data.redirectTo); // "/admin" o "/portal", resuelto en el servidor
router.refresh();
```

## Input

| Campo             | Tipo     | Reglas                                                            | Requerido |
| ----------------- | -------- | ----------------------------------------------------------------- | --------- |
| `newPassword`     | `string` | Entre 8 y 72 caracteres; sin `trim`                                | Sí        |
| `confirmPassword` | `string` | Debe ser igual a `newPassword`; el error se asocia a este campo   | Sí        |

La contraseña actual (temporal) **no se pide**: la sesión ya está autenticada con ella. La contraseña nunca se recorta ni se normaliza.

```json
{ "newPassword": "nueva-contraseña-segura", "confirmPassword": "nueva-contraseña-segura" }
```

## Éxito

`ActionResult<ChangeTemporaryPasswordData>`, con `ChangeTemporaryPasswordData = { redirectTo: "/admin" | "/portal" }`

```json
{ "ok": true, "data": { "redirectTo": "/admin" }, "message": "Contraseña actualizada" }
```

Destino según rol activo, con la misma regla que `signIn`: `admin` → `/admin`, `member` → `/portal`; con ambos roles, `/admin` (criterio 5).
La ruta del cambio obligatorio es `/cambiar-contrasena`. Si la marca no está pendiente, la ruta redirige al destino normal y la Action devuelve `FORBIDDEN`.

## Errores

| code               | Cuándo                                                                                                                                           | message                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                                                                                                                    | Necesitas iniciar sesión para continuar                    |
| `FORBIDDEN`        | Hay sesión pero no hay cambio obligatorio pendiente; perfil no `pending`/`active`; o sin rol activo `admin`/`member`                                | No tienes permiso para realizar esta acción                |
| `VALIDATION_ERROR` | Falla `changeTemporaryPasswordSchema` (contraseña no válida o confirmación distinta); o Auth rechaza la nueva contraseña por política o por ser igual a la actual (`weak_password`, `same_password`) | Datos inválidos (con `fieldErrors`, p. ej. "La nueva contraseña debe ser distinta a la actual") |
| `INTERNAL_ERROR`   | Falla de Auth, de las lecturas de perfil/rol o del sistema                                                                                        | Error inesperado. Inténtalo de nuevo                       |

No hay `NOT_FOUND` ni `CONFLICT`. En `VALIDATION_ERROR`, la contraseña no cambia y la obligación permanece activa (criterio 6). Ante cualquier error, **no** se permite el acceso al portal (criterio 7). Los mensajes y `fieldErrors` nunca incluyen la contraseña.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Validación por capa

Orden: **sesión → estado de cambio obligatorio → Zod → Servicio**. Se verifica el estado antes de Zod porque determina si la persona está autorizada a usar la operación.

- **Action:**
  1. `auth.getUser()` validado en servidor (no la cookie sin verificar). Sin sesión → `UNAUTHORIZED`.
  2. Lee el perfil propio. Acepta `pending` o `active` con `must_change_password = true`; de otro modo → `FORBIDDEN`.
  3. `changeTemporaryPasswordSchema.safeParse`.
- **Servicio, comprobaciones previas (solo lectura):**
  1. `profiles.status` propio (`profiles_select_own`) es `pending` o `active` y `must_change_password` está activo; si no → `FORBIDDEN`.
  2. Lee roles activos propios (`user_roles_select_own`, `roles_select_assigned`) y resuelve `redirectTo`; sin `admin` ni `member` → `FORBIDDEN`.
  Se hace **antes** de escribir, para que una falla de lectura no deje la contraseña cambiada sin poder informar el destino.
- **Base de datos (RLS):** solo lecturas propias con el cliente de sesión. Las políticas de acceso a datos protegidos deniegan el acceso mientras `profiles.must_change_password = true`. `app_metadata.must_change_password` se sincroniza al crear la cuenta y cuando cambia la contraseña; la RLS usa el estado del perfil, no el claim del JWT. Se permite únicamente leer el perfil y roles propios mínimos para completar el flujo.

## Efectos en Auth y base de datos

| Paso | Dónde | Qué                                                                          | Cliente               |
| ---- | ----- | ---------------------------------------------------------------------------- | --------------------- |
| 1    | Auth  | Elimina `app_metadata.must_change_password` del usuario autenticado           | `createAdminClient()` |
| 2    | Auth  | `auth.updateUser({ password })` de la propia sesión; el trigger sincroniza `profiles.must_change_password` y activa el perfil si estaba `pending` | Sesión (`server.ts`) |
| 3    | Auth  | Verifica que el perfil ya no requiera cambio y renueva la sesión               | Sesión (`server.ts`)  |

- Al reemplazarse la contraseña en el paso 2, la temporal deja de ser válida (criterio 8). No existe ninguna copia que consultar: la contraseña temporal solo se mostró una vez al crearla.
- La marca se modifica con la clave de servicio porque el usuario no puede escribir su propio `app_metadata`; la Action solo permite operar sobre `user.id` de la sesión, nunca sobre un `userId` recibido por input.
- No se devuelve éxito ni `redirectTo` hasta que la renovación confirme que el nuevo token ya no contiene la marca. Si falla, se devuelve `INTERNAL_ERROR`; el usuario puede volver a iniciar sesión con su contraseña nueva para obtener una sesión actualizada.
- El trigger de Auth sincroniza `profiles.must_change_password`; la Action no escribe directamente tablas públicas ni cierra otras sesiones.

## Consistencia ante fallos

La Action primero quita la marca de Auth, pero el perfil sigue bloqueado en la base. El trigger
solo libera `profiles.must_change_password` después de que Auth confirme un cambio real de
contraseña; en ese mismo paso activa el perfil si estaba `pending`.

1. **Falla el paso 1:** no se cambia la contraseña y el perfil conserva `must_change_password = true`; RLS mantiene bloqueado el acceso a datos de negocio.
2. **Falla el paso 2:** aunque `app_metadata` ya no tenga la marca, el trigger no se ejecuta y `profiles.must_change_password` sigue activo. Se devuelve `VALIDATION_ERROR` o `INTERNAL_ERROR`; el usuario puede reintentar sin desbloquear datos.
3. **Falla la verificación o renovación del paso 3:** la contraseña ya cambió y el trigger liberó el perfil. Se devuelve `INTERNAL_ERROR` sin `redirectTo`; el usuario puede volver a iniciar sesión con su contraseña nueva para obtener una sesión fresca.
4. **Respuesta perdida:** si el cambio terminó pero el navegador no recibió la respuesta, el usuario puede iniciar sesión con su contraseña nueva; el perfil ya no tiene la marca pendiente.
5. Nunca se devuelve éxito ni `redirectTo` si los tres pasos no terminaron.

## Efectos secundarios

- Actualiza la contraseña en Supabase Auth, elimina la marca de cambio obligatorio y activa el perfil si estaba `pending`.
- La Action renueva la sesión mediante `@supabase/ssr` antes de navegar.
- El cliente navega a `redirectTo` y ejecuta `router.refresh()`.
- Usa `createAdminClient()` solo para la marca del propio usuario.
- No escribe contraseñas en logs ni en mensajes de error.
- Con `FORBIDDEN` por perfil no activo o sin rol, ejecuta `auth.signOut({ scope: "local" })`, igual que `signIn`.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant Auth as Supabase Auth (sesión + admin)
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: changeTemporaryPasswordAction(input)
  Action->>Auth: getUser() verificado
  Auth-->>Action: userId
  Action->>DB: leer status y profiles.must_change_password propios
  DB-->>Action: perfil pending/active + cambio pendiente | error
  alt sin sesión o sin cambio pendiente
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else sesión con cambio pendiente
    Action->>Zod: changeTemporaryPasswordSchema.safeParse(input)
    Zod-->>Action: data | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      Action->>Service: changeTemporaryPassword(data, userId)
      Service->>DB: leer status y roles activos propios
      DB-->>Service: perfil y roles | error
      alt perfil/rol inválido o lectura fallida
        Service-->>Action: FORBIDDEN / INTERNAL_ERROR
      else perfil y rol válidos
        Service->>Auth: admin elimina must_change_password de app_metadata del mismo userId
        Auth-->>Service: marca actualizada | error
        alt falla al actualizar metadata
          Service-->>Action: INTERNAL_ERROR
        else metadata actualizada
          Service->>Auth: updateUser({ password }) de la sesión
          Auth-->>Service: ok | weak_password / same_password / error
          alt Auth rechaza o falla al cambiar contraseña
            Service-->>Action: VALIDATION_ERROR / INTERNAL_ERROR
          else contraseña actualizada
            Auth->>DB: trigger limpia must_change_password y activa el perfil pending
            Service->>Auth: refreshSession()
            Service-->>Action: ChangeTemporaryPasswordData | INTERNAL_ERROR
          end
        end
      end
      Action-->>Front: ActionResult<ChangeTemporaryPasswordData>
    end
  end
```

## Estado y pendientes

1. **Política de contraseña.** `newPassword` acepta entre 8 y 72 caracteres, sin recorte. Supabase Auth valida la política final; las contraseñas temporales generadas tienen 16 caracteres.
2. **RLS durante el cambio obligatorio.** La migración `20261201020000_keep_user_pending_until_first_password_change.sql` permite leer únicamente roles propios mientras `profiles.must_change_password` está activo; `has_permission()` y `current_member_id()` siguen bloqueando datos de negocio.
3. **Protección de rutas.** [`Contrato_getCurrentUser.md`](../auth/Contrato_getCurrentUser.md), `/admin`, `/portal` y la ruta `/cambiar-contrasena` aplican la redirección según el estado de cambio obligatorio.
4. **Entrega perdida de la contraseña temporal.** La Action de reemisión genera una clave nueva, no recupera la anterior y fuerza nuevamente el cambio obligatorio; falta construir el listado de usuarios y su interfaz de reemisión.
5. **Actualización documental del alcance.** [`Contrato_signIn.md`](../auth/Contrato_signIn.md) y [`Contrato_auth.md`](../auth/Contrato_auth.md) incorporan el destino obligatorio de cambio y la operación relacionada.

## Estado de implementación

El Action, schema y service de cambio obligatorio están implementados. `signIn` dirige al usuario
con cambio pendiente a `/cambiar-contrasena`; la ruta, el formulario y la protección de `/admin` y
`/portal` también están implementados. La integración de reemisión desde el listado de usuarios y
las pruebas de extremo a extremo siguen pendientes.
