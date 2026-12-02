# reissueTemporaryPassword — Reemitir contraseña temporal

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-USUARIOS-006`](../../Historias_de_usuarios/usuarios/HU_reemitir_contrasena_temporal.md) |
| Módulo | [`Contrato_users.md`](./Contrato_users.md) |
| UI | `src/features/admin/components/user-detail-panel.tsx` |
| Action | `src/actions/users/reissueTemporaryPassword.action.ts` (`reissueTemporaryPasswordAction`) |
| Schema | `src/core/schemas/users/reissueTemporaryPassword.schema.ts` |
| Servicio | `src/core/services/users/reissueTemporaryPassword.service.ts` |
| Permisos | `users.manage` y, según roles activos del objetivo, `roles.manage` y/o `members.manage` |
| Transporte | Server Action |

## Uso desde el front

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `reissueTemporaryPasswordAction` | `src/actions/users/reissueTemporaryPassword.action.ts` | Emite una nueva clave temporal |

El componente consume la Action; TypeScript infiere su tipo de respuesta desde el valor retornado.

## Input

`{ userId: string }`. `userId` debe ser UUID válido.

```json
{ "userId": "00000000-0000-4000-8000-000000000001" }
```

## Éxito

`ActionResult<{ userId: string; temporaryPassword: string }>` con mensaje `Contraseña temporal emitida`. La clave se devuelve una sola vez y nunca se registra ni se persiste.

```json
{ "ok": true, "data": { "userId": "00000000-0000-4000-8000-000000000001", "temporaryPassword": "<secreto de un solo uso>" }, "message": "Contraseña temporal emitida" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | `userId` no es UUID; incluye `fieldErrors` | No aplica |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `FORBIDDEN` | Falta permiso o el objetivo no es elegible | No aplica |
| `NOT_FOUND` | No existe el perfil objetivo | No aplica |
| `CONFLICT` | La cuenta objetivo no tiene rol asignado | No aplica |
| `INTERNAL_ERROR` | Fallo de base de datos, Auth Admin o sistema | No aplica |

```json
{ "ok": false, "error": { "code": "FORBIDDEN", "message": "No tienes permiso para realizar esta acción" } }
```

## Validación, autorización y efectos

La Action valida sesión y `users.manage`, luego valida el UUID. El servicio prohíbe reemitir la contraseña propia; solo admite perfiles `active` o `pending` con `must_change_password = true`, al menos un rol activo conocido (`admin` o `member`) y, para socios, membresía activa. También exige al actor permiso sobre los roles de la cuenta objetivo.

Con `createAdminClient()` genera una contraseña temporal nueva y actualiza la contraseña y `app_metadata.must_change_password = true` en Supabase Auth. No devuelve ni consulta la contraseña anterior. Al éxito, la Action ejecuta `revalidatePath("/admin/users")`. El perfil sigue bloqueado hasta que su titular cambie la contraseña.

## Efectos secundarios

Actualiza la contraseña y `app_metadata.must_change_password` en Supabase Auth; invalida `/admin/users`. La clave temporal solo se devuelve en la respuesta exitosa.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as reissueTemporaryPasswordAction
  participant Auth as Supabase Auth (sesión)
  participant Zod as reissueTemporaryPasswordSchema
  participant Service as reissueTemporaryPassword
  participant DB as Supabase DB (RLS)
  participant Admin as Supabase Auth Admin
  Front->>Action: {userId}
  Action->>Auth: auth.getUser()
  Auth-->>Action: usuario | UNAUTHORIZED
  Action->>DB: has_permission(users.manage)
  DB-->>Action: true | false/error
  Action->>Zod: safeParse(input)
  Zod-->>Action: UUID | fieldErrors
  Action->>Service: userId, actorId, cliente sesión
  Service->>DB: validar objetivo, roles, membresía y permisos del actor
  DB-->>Service: datos autorizados | error
  Service->>Admin: getUserById + updateUserById(password, app_metadata)
  Admin-->>Service: usuario actualizado | error
  Service-->>Action: temporaryPassword | error
  Action-->>Front: ActionResult<ReissueTemporaryPasswordData>
```

## Referencias

- HU: [`HU_reemitir_contrasena_temporal.md`](../../Historias_de_usuarios/usuarios/HU_reemitir_contrasena_temporal.md).
- Creación inicial: [`Contrato_createUser.md`](./Contrato_createUser.md).
- Cambio obligatorio: [`Contrato_changeTemporaryPassword.md`](./Contrato_changeTemporaryPassword.md).
