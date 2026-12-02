# updateUser — Editar datos de usuario

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-USUARIOS-004`](../../Historias_de_usuarios/usuarios/HU_editar_usuario.md) |
| Módulo | [`Contrato_users.md`](./Contrato_users.md) |
| UI | `src/features/admin/components/user-detail-panel.tsx` |
| Action | `src/actions/users/updateUser.action.ts` (`updateUserAction`) |
| Schema | `src/core/schemas/users/updateUser.schema.ts` (`updateUserSchema`) |
| Servicio | `src/core/services/users/updateUser.service.ts` (`updateUser`) |
| Permiso | `users.manage`; para actualizar los datos de socio también se requiere `members.manage` |
| Transporte | Server Action; no existe Route Handler equivalente |

## Uso desde el front

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `updateUserAction` | `src/actions/users/updateUser.action.ts` | Envía los cambios de la cuenta |

El formulario de detalle envía los campos comunes y, cuando el actor puede leer datos de socio y el usuario ya tiene una membresía, también envía sus identificadores de socio y documento. La Action y el servicio son la frontera de servidor; no se importan servicios desde componentes cliente.

## Input

El schema es un objeto estricto y exige estos campos:

| Campo | Tipo | Reglas | Requerido |
| ----- | ---- | ------ | --------- |
| `userId` | `string` | UUID | Sí |
| `email` | `string` | Recortado y con formato válido | Sí |
| `name` | `string` | Recortado, 2–50 caracteres | Sí |
| `lastName` | `string` | Recortado, 2–50 caracteres | Sí |
| `phone` | `string \| null \| undefined` | Recortado, máximo 30; vacío se normaliza a `null` | No |
| `member` | objeto | Si se envía, valida los campos siguientes | No |
| `member.memberNumber` | `string` | Recortado, 1–30 caracteres | Con `member` |
| `member.documentNumber` | `string` | Recortado, 6–20 caracteres | Con `member` |

```json
{ "userId": "00000000-0000-4000-8000-000000000001", "email": "ana@example.test", "name": "Ana", "lastName": "Pérez", "phone": null }
```

No acepta `roles`. No crea una membresía nueva ni modifica las asignaciones de rol. El formulario solo envía `member` cuando la cuenta ya tiene membresía y el actor tiene `members.manage`.

## Éxito

`ActionResult<UpdateUserData>` con `id`, `email`, `name`, `lastName`, `phone` y `member` cuando se envía y se autoriza su actualización. Mensaje: `Usuario actualizado correctamente.`

```json
{ "ok": true, "data": { "id": "00000000-0000-4000-8000-000000000001", "email": "ana@example.test", "name": "Ana", "lastName": "Pérez", "phone": null }, "message": "Usuario actualizado correctamente." }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | Input inválido; incluye `fieldErrors` | No aplica |
| `UNAUTHORIZED` | No hay sesión válida | No aplica |
| `FORBIDDEN` | Falta `users.manage` o RLS deniega una actualización | No aplica |
| `NOT_FOUND` | Perfil inexistente o actualización sin fila | No aplica |
| `CONFLICT` | Email o identificadores de socio duplicados | No aplica |
| `INTERNAL_ERROR` | Error de Auth, base de datos o sistema | No aplica |

```json
{ "ok": false, "error": { "code": "CONFLICT", "message": "Ya existe un usuario registrado con ese correo electrónico.", "fieldErrors": { "email": ["Ya existe un usuario registrado con ese correo electrónico."] } } }
```

## Validación y autorización

Orden: **sesión → `users.manage` → Zod → Servicio**. La Action valida `auth.getUser()`, ejecuta `has_permissions` para `users.manage` y `members.manage`, valida `updateUserSchema` y pasa el booleano `canManageMembers` al servicio. Si el input incluye `member` pero no se tiene `members.manage`, el servicio omite esa actualización; la interfaz oculta los campos al usuario sin ese permiso.

El servicio lee el email actual del perfil. Si cambia, actualiza el correo en Supabase Auth con `createAdminClient()` y `email_confirm: true`. Luego actualiza nombre, apellido y teléfono en `profiles`; si se recibió `member` y está autorizado, actualiza el registro existente en `members`. RLS y constraints únicos siguen aplicándose.

## Efectos secundarios y consistencia

- Puede cambiar el correo de `auth.users`, campos del perfil y, si corresponde, número/documento de socio.
- En éxito, la Action llama a `revalidatePath("/admin/users")` y `revalidatePath(`/admin/users/${userId}`)`.
- **Las escrituras no son atómicas y actualmente no hay compensación:** el email puede actualizarse antes de que fallen las escrituras públicas; perfil y socio se actualizan en paralelo. Un error posterior puede dejar cambios parciales aunque la Action devuelva error. No se debe documentar una garantía de rollback hasta que el servicio la implemente.
- La Action devuelve éxito solo si todas las respuestas de escritura que comprueba son exitosas.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as updateUserAction
  participant Auth as Supabase Auth (sesión)
  participant Zod as updateUserSchema
  participant Service as updateUser
  participant Admin as Supabase Auth Admin
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: datos de perfil y socio
  Action->>Auth: auth.getUser()
  Auth-->>Action: usuario | UNAUTHORIZED | error
  Action->>DB: has_permissions(users.manage, members.manage)
  DB-->>Action: permisos | error
  Action->>Zod: safeParse(input)
  Zod-->>Action: datos | fieldErrors
  Action->>Service: updateUser(datos, canManageMembers)
  Service->>DB: SELECT email actual
  opt email cambió
    Service->>Admin: updateUserById(email)
  end
  par actualizar datos de perfil
    Service->>DB: UPDATE profiles
  and si hay member autorizado
    Service->>DB: UPDATE members
  end
  DB-->>Service: filas | error
  Service-->>Action: resultado (los cambios previos no tienen rollback)
  Action-->>Front: ActionResult<UpdateUserData>
```

## Referencias

- HU: [`HU_editar_usuario.md`](../../Historias_de_usuarios/usuarios/HU_editar_usuario.md).
- Creación de cuentas: [`Contrato_createUser.md`](./Contrato_createUser.md).
- Catálogo de errores: [`Contrato_errors.md`](../Contrato_errors.md).
