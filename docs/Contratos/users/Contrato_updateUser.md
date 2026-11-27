# updateUser — Editar usuario

| Campo      | Valor                                                                         |
| ---------- | ----------------------------------------------------------------------------- |
| HU         | [`HU-USUARIOS-004`](../../Historias_de_usuarios/usuarios/HU_editar_usuario.md) |
| Action     | `src/actions/users/updateUser.action.ts` (`updateUserAction`)                 |
| Schema     | `src/core/schemas/users/updateUser.schema.ts` (`updateUserSchema`)            |
| Servicio   | `src/core/services/users/updateUser.service.ts`                               |
| Permiso    | `users.manage`; si envía `roles` o edita datos de socio, además `members.manage` |
| Transporte | Server Action; no existe un Route Handler equivalente                         |

## Uso desde el front

| Import             | Ruta                                          | Para qué                                                                                     |
| ------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `updateUserAction` | `src/actions/users/updateUser.action.ts`      | Guarda los cambios de una cuenta                                                             |
| `ActionResult<T>`  | `src/core/types/action-result.ts`             | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `UpdateUserData`   | `src/core/types/users/updateUser.types.ts`    | Tipo de `data` en el caso de éxito (`userId`)                                                |
| `UpdateUserInput`  | `src/core/schemas/users/updateUser.schema.ts` | Tipo del input del formulario (solo el tipo)                                                 |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio y el schema son del back.

```tsx
const result = await updateUserAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data.userId; refrescar la vista con router.refresh()
```

## Input

Actualización **parcial**: solo se modifica lo que se envía. Debe enviarse al menos un campo además de `userId`; si no, `VALIDATION_ERROR`.

| Campo                   | Tipo                      | Reglas                                                                                   | Requerido |
| ----------------------- | ------------------------- | ---------------------------------------------------------------------------------------- | --------- |
| `userId`                | `string`                  | UUID válido                                                                              | Sí        |
| `name`                  | `string`                  | `trim`, 2–50                                                                             | No        |
| `lastName`              | `string`                  | `trim`, 2–50                                                                             | No        |
| `phone`                 | `string \| null`          | `trim`, máx. 30; vacío o `null` borra el teléfono                                        | No        |
| `email`                 | `string`                  | `trim`, formato de email válido                                                          | No        |
| `roles`                 | `("admin" \| "member")[]` | Si se envía: conjunto final deseado, mínimo 1, sin duplicados, solo roles activos        | No        |
| `member`                | `object`                  | Solo válido si el conjunto final de roles incluye `member`                               | Condicional |
| `member.memberNumber`   | `string`                  | `trim`, 1–30                                                                             | Condicional |
| `member.documentNumber` | `string`                  | `trim`, 6–20                                                                             | Condicional |

Reglas del conjunto final de roles (el enviado, o el actual si no se envía `roles`):

- Si incluye `member` y la cuenta **no** tiene registro en `members`: `member.memberNumber` y `member.documentNumber` son obligatorios (criterio 6).
- Si incluye `member` y la cuenta **ya** tiene registro: ambos campos de `member` son opcionales y se actualizan solo los enviados (criterio 7).
- Si no incluye `member` y se envía `member`: `VALIDATION_ERROR`.

Las reglas de campo reutilizan las definiciones de [`Contrato_createUser.md`](./Contrato_createUser.md) para tener una sola fuente.

```json
{
  "userId": "uuid",
  "phone": null,
  "email": "nuevo@cooperativa.test",
  "roles": ["admin", "member"],
  "member": { "memberNumber": "S-0001", "documentNumber": "30111222" }
}
```

## Éxito

`ActionResult<UpdateUserData>`, con `UpdateUserData = { userId: string }`

```json
{ "ok": true, "data": { "userId": "uuid" }, "message": "Usuario actualizado" }
```

## Errores

| code               | Cuándo                                                                                                                                                                                              | message                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                                                                                                                                                                       | Necesitas iniciar sesión para continuar                  |
| `FORBIDDEN`        | Falta `users.manage`; o se envía `roles`/`member` y falta `members.manage`                                                                                                                             | No tienes permiso para realizar esta acción              |
| `VALIDATION_ERROR` | Falla `updateUserSchema`; o el servicio detecta que faltan `member.*` al asignar `member` a una cuenta sin registro (con `fieldErrors`)                                                             | Datos inválidos                                          |
| `NOT_FOUND`        | No existe un perfil con ese `userId`                                                                                                                                                                | No se encontró el usuario solicitado                     |
| `CONFLICT`         | Email ya usado en Auth; `member_number`/`document_number` ya usados por otro socio; el cambio de roles dejaría sin administradores activos; un rol no existe o está inactivo                       | Específico por causa (ver abajo)                         |
| `INTERNAL_ERROR`   | Falla de Auth, DB o sistema (incluye fallas en la compensación)                                                                                                                                     | Error inesperado. Inténtalo de nuevo                     |

Mensajes específicos de `CONFLICT`: "Ya existe un usuario con ese correo", "Ya existe un socio con ese número de socio / documento", "Debe quedar al menos un administrador activo", "Rol no disponible". En todos los casos se conservan los datos anteriores.

## Validación por capa

Orden: **sesión → `users.manage` → Zod → permiso adicional → Servicio**.

- **Action:** sesión, `has_permission('users.manage')`, `updateUserSchema.safeParse`. Si el input incluye `member` o `roles`, exige además `has_permission('members.manage')`. Como `roles` representa el conjunto final, la Action no puede inferir si se quita `member` sin consultar el estado previo; exigir el permiso en todo cambio de roles evita esa ambigüedad y protege la asignación y remoción.
- **Servicio, lecturas previas (instantánea del estado actual):** perfil (`NOT_FOUND` si no existe), email actual en Auth, roles actuales, registro de socio.
- **Servicio, comprobaciones previas (antes de escribir nada):**
  1. Roles pedidos existen y están activos.
  2. Regla de `member` según el conjunto final de roles (ver Input).
  3. `member_number`/`document_number` no usados por **otro** socio.
  4. **Último administrador:** si el cambio quita `admin` a una cuenta que hoy es administrador activo y no queda otra cuenta con `status = 'active'` y rol `admin` activo → `CONFLICT`. Esta comprobación previa mejora el mensaje, pero la base de datos debe volver a comprobarla dentro de una operación serializada junto con la escritura.
- **Base de datos (RLS):** `profiles_update_admin`, `user_roles_insert_admin` / `user_roles_delete_admin` (`users.manage`), `members_insert_admin` / `members_update_admin` (`members.manage`). `UNIQUE` y `CHECK` son la autoridad final ante carreras.

## Efectos en Auth y base de datos

Solo se ejecuta lo que cambió respecto de la instantánea:

| Paso | Dónde                     | Qué                                                                                       | Cliente               |
| ---- | ------------------------- | ----------------------------------------------------------------------------------------- | --------------------- |
| 1    | Auth                      | `admin.updateUserById({ email, email_confirm: true })`: cambio directo, sin confirmación  | `createAdminClient()` |
| 2    | `profiles`                | `name`, `last_name`, `phone`                                                              | Sesión (RLS)          |
| 3    | `user_roles`              | Borra los roles que sobran e inserta los que faltan (diferencia, no "borrar todo y reinsertar") | Sesión (RLS)     |
| 4    | `members`                 | Inserta el registro (si faltaba) o actualiza `member_number`/`document_number`            | Sesión (RLS)          |

- Quitar el rol `member` **no** borra `members` ni `invoices` (criterio 8); `members.is_active` no cambia.
- No cambia `profiles.status` ni la contraseña (fuera de alcance).
- El email se actualiza en Auth, que es su única fuente; no se copia a tablas públicas.

## Consistencia ante fallos

Auth y las tablas públicas no comparten transacción. Garantías del contrato:

1. **Primero todo lo que se puede comprobar sin escribir** (comprobaciones previas). La mayoría de los conflictos se detectan antes del primer cambio.
2. **Orden de escritura:** Auth (paso 1) primero, porque es lo más propenso a fallar por conflicto y es reversible volviendo a poner el email anterior; luego pasos 2–4.
3. **Compensación:** ante una falla en el paso N, se revierten en orden inverso los pasos ya aplicados usando la instantánea (restaurar `members`, restaurar la diferencia de `user_roles`, restaurar campos de `profiles`, restaurar el email en Auth).
4. **Nunca se informa éxito parcial** (criterio 10): ante cualquier falla se devuelve error y no se muestra el conjunto como aplicado.
5. **Si la compensación falla:** `INTERNAL_ERROR` y registro en servidor de `userId`, paso fallido y paso no revertido (sin datos sensibles) para conciliación manual.
6. **Último administrador:** la comprobación de la aplicación no es la garantía final. La escritura de roles debe participar en la misma operación serializada que el cambio de estado de cuenta; ambas deben impedir transaccionalmente dejar cero administradores activos.

## Efectos secundarios

- Puede modificar `auth.users` (email), `profiles`, `user_roles` y `members`.
- Usa `createAdminClient()` solo para el email (y para restaurarlo en compensación).
- La Action invalida la caché de las vistas de usuarios.
- No cierra sesiones activas de la cuenta editada (fuera de alcance).

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant Auth as Supabase Auth (admin)
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: updateUserAction(input)
  Action->>Action: validar sesión y users.manage
  alt sin sesión o sin users.manage
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else autorizado
    Action->>Zod: updateUserSchema.safeParse(input)
    Zod-->>Action: data | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      alt input incluye roles o member y falta members.manage
        Action-->>Front: ActionResult<FORBIDDEN>
      else autorizado o no requiere permiso de socio
        Action->>Service: updateUser(data)
        Service->>DB: instantánea (perfil, roles, socio)
        Service->>Auth: email actual (si se necesita)
        Service->>Service: validar roles, unicidad y regla del último admin
        Service->>Auth: actualizar email (si cambió)
        Service->>DB: actualizar profiles, user_roles y members
        Service-->>Service: si falla: compensar en orden inverso
        Service-->>Action: userId | NOT_FOUND / CONFLICT / INTERNAL_ERROR
        Action-->>Front: ActionResult<UpdateUserData>
      end
    end
  end
```

## Decisiones pendientes

1. **Atomicidad de las tablas públicas.** Esta ficha asume compensación en el servicio, válida con el esquema actual. Alternativa más fuerte: una función SQL `SECURITY INVOKER` que aplique los pasos 2–4 en una sola transacción (nueva migración); solo quedaría compensar el email de Auth. Es la misma decisión que en [`Contrato_createUser.md`](./Contrato_createUser.md).
2. **Protección del último administrador ante concurrencia.** Es un requisito, no una optimización opcional. Antes de implementar, la escritura de `user_roles` y el cambio de `profiles.status` deben usar una garantía transaccional serializada común; una comprobación previa en el servicio no basta. Aplica también a [`Contrato_changeUserStatus.md`](./Contrato_changeUserStatus.md).
3. **Acceso a facturas tras quitar el rol `member`.** `current_member_id()` (RLS) valida `members.is_active` y perfil activo, pero **no** el rol. Una cuenta a la que se le quita `member` sigue pudiendo leer sus facturas vía API si conserva `is_active = true`. La HU dice que no se elimina el registro, pero no define si debe desactivarse. Decidir si quitar el rol pone `is_active = false`, o si se ajusta `current_member_id()`.
4. **Volver a asignar `member` a una cuenta con registro previo.** Se reutiliza el registro existente. Falta decidir si debe reactivarse `is_active` en ese momento.
5. **Cambio de email y sesiones abiertas.** El email cambia sin confirmación; las sesiones existentes no se cierran (fuera de alcance). Confirmar que es aceptable.
