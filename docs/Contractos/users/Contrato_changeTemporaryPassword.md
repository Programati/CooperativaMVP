# changeTemporaryPassword — Cambiar contraseña temporal en el primer acceso

| Campo      | Valor                                                                                   |
| ---------- | --------------------------------------------------------------------------------------- |
| HU         | [`HU-AUTH-003`](../../Historias_de_usuarios/auth/HU_cambiar_contrasena_temporal.md)     |
| Action     | `src/actions/auth/changeTemporaryPassword.action.ts` (`changeTemporaryPasswordAction`)  |
| Schema     | `src/core/schemas/auth/changeTemporaryPassword.schema.ts` (`changeTemporaryPasswordSchema`) |
| Servicio   | `src/core/services/auth/changeTemporaryPassword.service.ts`                             |
| Permiso    | Usuario autenticado, con perfil `active` y cambio obligatorio pendiente; solo su propia cuenta |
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
| `newPassword`     | `string` | Política de contraseña (ver decisiones pendientes); sin `trim`    | Sí        |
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
| `FORBIDDEN`        | Hay sesión pero no hay cambio obligatorio pendiente; perfil no `active`; o sin rol activo `admin`/`member`                                        | No tienes permiso para realizar esta acción                |
| `VALIDATION_ERROR` | Falla `changeTemporaryPasswordSchema` (contraseña no válida o confirmación distinta); o Auth rechaza la nueva contraseña por política o por ser igual a la actual (`weak_password`, `same_password`) | Datos inválidos (con `fieldErrors`, p. ej. "La nueva contraseña debe ser distinta a la actual") |
| `INTERNAL_ERROR`   | Falla de Auth, de las lecturas de perfil/rol o del sistema                                                                                        | Error inesperado. Inténtalo de nuevo                       |

No hay `NOT_FOUND` ni `CONFLICT`. En `VALIDATION_ERROR`, la contraseña no cambia y la obligación permanece activa (criterio 6). Ante cualquier error, **no** se permite el acceso al portal (criterio 7). Los mensajes y `fieldErrors` nunca incluyen la contraseña.

## Validación por capa

Orden: **sesión → estado de cambio obligatorio → Zod → Servicio**. Se verifica el estado antes de Zod porque determina si la persona está autorizada a usar la operación.

- **Action:**
  1. `auth.getUser()` validado en servidor (no la cookie sin verificar). Sin sesión → `UNAUTHORIZED`.
  2. Lee la marca de cambio obligatorio del usuario autenticado. Si no está pendiente → `FORBIDDEN`.
  3. `changeTemporaryPasswordSchema.safeParse`.
- **Servicio, comprobaciones previas (solo lectura):**
  1. `profiles.status` propio (`profiles_select_own`) es `active`; si no → `FORBIDDEN`.
  2. Lee roles activos propios (`user_roles_select_own`, `roles_select_assigned`) y resuelve `redirectTo`; sin `admin` ni `member` → `FORBIDDEN`.
  Se hace **antes** de escribir, para que una falla de lectura no deje la contraseña cambiada sin poder informar el destino.
- **Base de datos (RLS):** solo lecturas propias con el cliente de sesión. Las políticas de acceso a datos protegidos deben denegar el acceso mientras `app_metadata.must_change_password = true`. Se debe permitir únicamente la lectura mínima del perfil y de los roles propios que necesita el flujo para verificar estado y resolver el destino; `has_permission` y `current_member_id` no deben habilitar datos de negocio durante el cambio obligatorio.

## Efectos en Auth y base de datos

| Paso | Dónde | Qué                                                                          | Cliente               |
| ---- | ----- | ---------------------------------------------------------------------------- | --------------------- |
| 1    | Auth  | `auth.updateUser({ password })` de la propia sesión                          | Sesión (`server.ts`)  |
| 2    | Auth  | Elimina la marca de cambio obligatorio (`app_metadata`) del propio usuario   | `createAdminClient()` |
| 3    | Auth  | Renueva la sesión para que los claims reflejen la marca eliminada             | Sesión (`server.ts`)  |

- Al reemplazarse la contraseña en el paso 1, la temporal deja de ser válida (criterio 8). No existe ninguna copia que consultar: la contraseña temporal solo se mostró una vez al crearla.
- La marca se modifica con la clave de servicio porque el usuario no puede escribir su propio `app_metadata`; la Action solo permite operar sobre `user.id` de la sesión, nunca sobre un `userId` recibido por input.
- No se devuelve éxito ni `redirectTo` hasta que la renovación de sesión confirme que el nuevo token ya no contiene la marca. Si falla, se devuelve `INTERNAL_ERROR`; el usuario puede volver a iniciar sesión con su contraseña nueva para obtener una sesión actualizada.
- No modifica tablas públicas ni cierra otras sesiones (fuera de alcance).

## Consistencia ante fallos

El orden **contraseña primero, marca después** es deliberado: la falla intermedia es la segura.

1. **Falla el paso 1:** nada cambió. `VALIDATION_ERROR` o `INTERNAL_ERROR`; la marca sigue activa y el usuario sigue bloqueado.
2. **Falla el paso 2 (contraseña ya cambiada):** el servicio vuelve a consultar la marca en Auth. Si sigue activa, devuelve `INTERNAL_ERROR` y registra `userId` (sin contraseña); la aplicación y RLS mantienen bloqueado el acceso. Si ya fue eliminada pese al error de respuesta, continúa con la renovación de sesión. El orden inverso (borrar la marca antes) podría dejar la contraseña temporal vigente sin obligación de cambio, y por eso no se usa.
3. **Falla el paso 3:** la contraseña nueva y la marca ya quedaron actualizadas en Auth, pero el token de la sesión puede seguir incluyendo la marca anterior. Se devuelve `INTERNAL_ERROR` sin `redirectTo`; el usuario puede volver a iniciar sesión para obtener una sesión fresca. Mientras tanto, RLS puede denegar acceso por el claim anterior, pero no conceder acceso indebido.
4. **Limitación conocida:** si falla el paso 2 y la persona reintenta con la misma contraseña que ya guardó, Auth devolverá `same_password` y verá el error de "distinta a la actual". Debe elegir otra contraseña. Se acepta en el MVP.
5. Nunca se devuelve éxito ni `redirectTo` si los tres pasos no terminaron.

## Efectos secundarios

- Actualiza la contraseña en Supabase Auth y elimina la marca de cambio obligatorio.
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
  Action->>Auth: getUser() verificado + leer marca
  Auth-->>Action: userId + must_change_password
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
        Service->>Auth: updateUser({ password })
        Auth-->>Service: ok | weak_password / same_password / error
        alt Auth rechaza o falla al cambiar contraseña
          Service-->>Action: VALIDATION_ERROR / INTERNAL_ERROR
        else contraseña actualizada
          Service->>Auth: admin actualiza app_metadata del mismo userId
          Auth-->>Service: confirmar marca eliminada | resultado ambiguo
          alt marca eliminada
            Service->>Auth: refreshSession()
            Service-->>Action: ChangeTemporaryPasswordData | INTERNAL_ERROR
          else marca sigue activa
            Service-->>Action: INTERNAL_ERROR
          end
        end
      end
      Action-->>Front: ActionResult<ChangeTemporaryPasswordData>
    end
  end
```

## Decisiones pendientes

1. **Política de contraseña.** Definir longitud y reglas de `newPassword`. Propuesta: mínimo 8 y máximo 72 caracteres (límite práctico de bcrypt). Debe coincidir con la política configurada en Supabase Auth, porque Auth es quien la aplica en última instancia, y la contraseña temporal generada en [`Contrato_createUser.md`](./Contrato_createUser.md) debe cumplirla.
2. **RLS durante el cambio obligatorio.** La marca elegida es `app_metadata.must_change_password`, leída de Auth y reflejada en el JWT. Antes de implementar, actualizar `has_permission` y `current_member_id` (o equivalentes) para bloquear datos de negocio, conservando solo las lecturas propias mínimas para completar la validación del flujo.
3. **Protección de rutas.** [`Contrato_getCurrentUser.md`](../auth/Contrato_getCurrentUser.md) y los layouts deben aplicar `mustChangePassword` y dejar accesible `/cambiar-contrasena`, bloqueando `/admin` y `/portal` mientras la marca siga activa.
4. **Entrega perdida de la contraseña temporal.** Si la respuesta de creación se pierde, la contraseña no se puede recuperar; el flujo seguro de reemisión/restablecimiento queda pendiente en [`Contrato_createUser.md`](./Contrato_createUser.md) y debe resolverse antes de implementar.
5. **Actualización documental del alcance.** [`Contrato_signIn.md`](../auth/Contrato_signIn.md) y [`Contrato_auth.md`](../auth/Contrato_auth.md) incorporan el destino obligatorio de cambio y la operación relacionada.
