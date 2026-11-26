# changeUserStatus — Activar o desactivar usuario

| Campo      | Valor                                                                               |
| ---------- | ----------------------------------------------------------------------------------- |
| HU         | [`HU-USUARIOS-005`](../../Historias_de_usuarios/usuarios/HU_cambiar_estado_usuario.md) |
| Action     | `src/actions/users/changeUserStatus.action.ts` (`changeUserStatusAction`)           |
| Schema     | `src/core/schemas/users/changeUserStatus.schema.ts` (`changeUserStatusSchema`)      |
| Servicio   | `src/core/services/users/changeUserStatus.service.ts`                               |
| Permiso    | `users.manage`                                                                      |
| Transporte | Server Action; no existe un Route Handler equivalente                               |

## Uso desde el front

| Import                   | Ruta                                              | Para qué                                                                                     |
| ------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `changeUserStatusAction` | `src/actions/users/changeUserStatus.action.ts`    | Activa o desactiva una cuenta                                                                |
| `ActionResult<T>`        | `src/core/types/action-result.ts`                 | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `ChangeUserStatusData`   | `src/core/types/users/changeUserStatus.types.ts`  | Tipo de `data` en el caso de éxito (`userId`, `status`)                                      |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio y el schema son del back.

```tsx
const result = await changeUserStatusAction({ userId, status: "inactive" });

if (!result.ok) {
  // result.error.code (FORBIDDEN si es la propia cuenta, CONFLICT si es el último admin)
  return;
}

// result.data.status; router.refresh()
```

## Input

| Campo    | Tipo                      | Reglas                                                        | Requerido |
| -------- | ------------------------- | ------------------------------------------------------------- | --------- |
| `userId` | `string`                  | UUID válido                                                   | Sí        |
| `status` | `"active" \| "inactive"`  | Estado destino. `pending` no es un destino válido             | Sí        |

```json
{ "userId": "uuid", "status": "inactive" }
```

## Éxito

`ActionResult<ChangeUserStatusData>`, con `ChangeUserStatusData = { userId: string; status: "active" | "inactive" }`

```json
{
  "ok": true,
  "data": { "userId": "uuid", "status": "inactive" },
  "message": "Cuenta desactivada"
}
```

Mensaje: "Cuenta desactivada" o "Cuenta activada". La operación es **idempotente**: si la cuenta ya está en el estado destino, devuelve éxito sin cambios en Auth.

## Errores

| code               | Cuándo                                                                                                                                                      | message                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                                                                                                                               | Necesitas iniciar sesión para continuar                       |
| `FORBIDDEN`        | Falta `users.manage`; o `userId` es la propia cuenta y `status = 'inactive'`                                                                                | No tienes permiso para realizar esta acción / "No puedes desactivar tu propia cuenta" |
| `VALIDATION_ERROR` | Falla `changeUserStatusSchema`                                                                                                                              | Datos inválidos                                               |
| `NOT_FOUND`        | No existe un perfil con ese `userId`                                                                                                                        | No se encontró el usuario solicitado                          |
| `CONFLICT`         | Desactivar la última cuenta activa con rol `admin`; activar una cuenta sin ningún rol activo (`admin`/`member`); la cuenta está en `pending`               | "Debe quedar al menos un administrador activo" / "La cuenta no tiene un rol activo" / "La cuenta está pendiente y no puede activarse desde aquí" |
| `INTERNAL_ERROR`   | Falla de DB o del sistema                                                                                                                                  | Error inesperado. Inténtalo de nuevo                          |

`fieldErrors` solo con `VALIDATION_ERROR`. En todos los errores previos a la escritura el estado no cambia.

## Validación por capa

Orden: **sesión → permiso → Zod → Servicio**.

- **Action:** sesión, `has_permission('users.manage')`, `changeUserStatusSchema.safeParse`.
- **Servicio, comprobaciones previas (sin escribir):**
  1. El perfil existe (`NOT_FOUND`) y su estado actual no es `pending` (`CONFLICT`).
  2. Si `status = 'inactive'` y `userId` es el usuario de la sesión → `FORBIDDEN` (criterio 4).
  3. Si `status = 'inactive'` y la cuenta es hoy un administrador activo: debe existir otra cuenta con `status = 'active'` y rol `admin` activo; si no → `CONFLICT` (criterio 5).
  4. Si `status = 'active'`: la cuenta tiene al menos un rol activo entre `admin` y `member`; si no → `CONFLICT` (criterio 7).
- **Base de datos (RLS):** `profiles_update_admin` (`users.manage`). El trigger `protect_profile_status` también exige `users.manage` para cambiar `status`.

## Efectos en Auth y base de datos

El estado de `profiles.status` es la fuente de verdad para habilitar la aplicación. La operación no aplica ni quita bloqueos de Supabase Auth: así, reactivar una cuenta no borra un bloqueo independiente aplicado por otro motivo.

**Desactivar o activar:**

| Dónde      | Qué                                                  | Cliente      |
| ---------- | ---------------------------------------------------- | ------------ |
| `profiles` | Actualiza `status` al destino autorizado             | Sesión (RLS) |

- No se elimina el usuario de Auth, el perfil, los roles, `members` ni `invoices`. `members.is_active` no se toca: cuenta y membresía son independientes (criterio 6).
- Con la cuenta `inactive`, `has_permission`, `is_active_user` y `current_member_id` deniegan el acceso a los datos según RLS, aunque exista un JWT vigente.
- `signIn` rechaza el acceso de la cuenta cuyo perfil no está activo. Los layouts consultan `getCurrentUser` y no permiten entrar a las áreas protegidas.
- No usa `createAdminClient()` ni modifica `ban_duration`.

## Consistencia ante fallos

El cambio de estado debe ser una escritura transaccional. La regla del último administrador se vuelve a comprobar dentro de la misma transacción que actualiza el perfil:

1. La lectura previa puede anticipar `NOT_FOUND`, `FORBIDDEN` o `CONFLICT` con mensajes claros, pero no es la garantía de integridad.
2. Al persistir el estado, la base de datos debe serializar las operaciones que cambian el estado de cuentas administradoras y las que quitan el rol `admin`. Ambas operaciones deben usar la misma garantía; si no, dos solicitudes concurrentes podrían dejar cero administradores activos.
3. Si la escritura transaccional falla, no cambia el estado y se devuelve `INTERNAL_ERROR`. Nunca se informa éxito parcial.
4. Si el perfil ya tiene el estado destino y las reglas de negocio siguen cumpliéndose, la operación devuelve éxito de forma idempotente.

## Efectos secundarios

- Modifica únicamente `profiles.status`.
- No cierra sesiones en otros navegadores o dispositivos; RLS y `getCurrentUser` deben cortar el acceso a datos y rutas protegidas.
- La Action invalida la caché de las vistas de usuarios.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: changeUserStatusAction(input)
  Action->>Action: validar sesión y users.manage
  alt sin sesión o sin users.manage
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else autorizado
    Action->>Zod: changeUserStatusSchema.safeParse(input)
    Zod-->>Action: data | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      Action->>Service: changeUserStatus(data)
      Service->>DB: leer perfil, roles y administradores activos
      Service->>DB: transacción serializada: revalidar último admin y actualizar status
      DB-->>Service: status actualizado | conflicto
      Service-->>Action: userId + status | NOT_FOUND / FORBIDDEN / CONFLICT / INTERNAL_ERROR
      Action-->>Front: ActionResult<ChangeUserStatusData>
    end
  end
```

## Decisiones pendientes

1. **Implementación de la protección concurrente del último administrador.** Es un requisito para implementar, no una alternativa opcional. La escritura de estado y la modificación de roles deben usar una garantía transaccional serializada común, como se define en [`Contrato_updateUser.md`](./Contrato_updateUser.md).
2. **Activar cuentas `pending`.** La HU solo cubre `inactive`↔`active`; la ficha rechaza `pending` con `CONFLICT`. Confirmar si alguna cuenta `pending` debe poder activarse desde aquí.
3. **Sesiones ya abiertas.** RLS debe denegar las consultas posteriores y los layouts deben comprobar `profiles.status` mediante [`Contrato_getCurrentUser.md`](../auth/Contrato_getCurrentUser.md). La sesión local de Supabase puede seguir existiendo, pero no debe permitir acceder a rutas ni datos protegidos.
