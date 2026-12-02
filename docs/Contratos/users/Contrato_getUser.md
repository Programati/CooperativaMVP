# getUser — Ver detalle de usuario

| Campo      | Valor                                                                    |
| ---------- | ------------------------------------------------------------------------ |
| HU         | [`HU-USUARIOS-003`](../../Historias_de_usuarios/usuarios/HU_ver_usuario.md) |
| Action     | `src/actions/users/getUser.action.ts` (`getUserAction`)                  |
| Schema     | `src/core/schemas/users/getUser.schema.ts` (`getUserSchema`)             |
| Servicio   | `src/core/services/users/getUser.service.ts`                             |
| Permiso    | `users.manage`; los datos de socio además requieren `members.manage`     |
| Transporte | Server Action; no existe un Route Handler equivalente. La página de detalle puede invocar el servicio desde un Server Component, pero debe ejecutar antes el mismo control de sesión, permisos y `getUserSchema` |

## Uso desde el front

| Import           | Ruta                                       | Para qué                                                                                     |
| ---------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `getUserAction`  | `src/actions/users/getUser.action.ts`      | Consulta el detalle de una cuenta                                                            |
| `ActionResult<T>` | `src/core/types/action-result.ts`         | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `UserDetail`     | `src/core/types/users/getUser.types.ts`    | Tipo de `data` en el caso de éxito                                                           |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio y el schema son del back.

```tsx
const result = await getUserAction({ userId });

if (!result.ok) {
  // result.error.code (NOT_FOUND si no existe), result.error.message
  return;
}

// result.data: UserDetail
```

## Input

| Campo    | Tipo     | Reglas       | Requerido |
| -------- | -------- | ------------ | --------- |
| `userId` | `string` | UUID válido  | Sí        |

```json
{ "userId": "3f1c0c52-8a58-4a8e-9c53-1f2d5d7d1a11" }
```

## Éxito

`ActionResult<UserDetail>`

```ts
type UserDetail = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: "pending" | "active" | "inactive";
  roles: { code: string; name: string }[];
  // Solo si quien consulta tiene members.manage. Ausente si no lo tiene.
  // null si la cuenta no tiene registro de socio.
  member?: {
    id: string;
    memberNumber: string;
    documentNumber: string;
    isActive: boolean;
  } | null;
};
```

```json
{
  "ok": true,
  "data": {
    "id": "uuid",
    "name": "Ana",
    "lastName": "Pérez",
    "email": "ana@cooperativa.test",
    "phone": null,
    "status": "active",
    "roles": [{ "code": "member", "name": "Socio" }],
    "member": { "id": "uuid", "memberNumber": "S-0001", "documentNumber": "30111222", "isActive": true }
  },
  "message": "Usuario consultado"
}
```

- Un usuario con `users.manage` pero sin `members.manage` recibe el detalle **sin** la clave `member`. Se omite (no se devuelve `null`) para no confundir "sin permiso" con "sin registro de socio".
- Los campos se seleccionan explícitamente: nunca se devuelven contraseñas, credenciales temporales, hashes, tokens ni la marca de cambio obligatorio (criterio 6).

## Errores

| code               | Cuándo                                              | message                                     |
| ------------------ | --------------------------------------------------- | ------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                       | Necesitas iniciar sesión para continuar     |
| `FORBIDDEN`        | Sesión sin `users.manage`                           | No tienes permiso para realizar esta acción |
| `VALIDATION_ERROR` | `userId` no es un UUID válido                       | Datos inválidos                             |
| `NOT_FOUND`        | No existe un perfil con ese `userId`                | No se encontró el usuario solicitado        |
| `INTERNAL_ERROR`   | Falla de lectura en DB o Auth                       | Error inesperado. Inténtalo de nuevo        |

`fieldErrors` solo con `VALIDATION_ERROR`. No hay `CONFLICT`.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Validación por capa

Orden: **sesión → permiso → Zod → Servicio**.

- **Action:** sesión, `has_permission('users.manage')`, `getUserSchema.safeParse`. Resuelve además `has_permission('members.manage')` y se lo pasa al servicio para decidir si lee `members`.
- **Servicio:**
  1. Lee `profiles` por `id`; sin fila → `NOT_FOUND`.
  2. Lee `user_roles` → `roles` del usuario.
  3. Si hay `members.manage`, lee `members` por `profile_id`.
  4. Lee `email` desde Auth (`createAdminClient()`, solo lectura por `id`).
- **Server Component:** no debe invocar el servicio con un `userId` sin validar ni omitir la autorización. Debe validar el parámetro con el mismo `getUserSchema` y comprobar sesión y `users.manage` antes de llamar al servicio; la Action y la página pueden reutilizar una función de aplicación común para evitar duplicar reglas.
- **Base de datos (RLS):** `profiles_select_admin`, `user_roles_select_admin` (`users.manage`), `members_select_admin` (`members.manage`). El nombre/código de rol se lee de `roles` (`roles_manage` exige `roles.manage`).

## Efectos en Auth y base de datos

- Solo lectura. `createAdminClient()` únicamente para leer el `email` de `auth.users`; se descarta el resto del objeto de Auth.

## Consistencia ante fallos

- Operación de lectura: sin cambios que revertir.
- Si falla cualquiera de las lecturas, devuelve `INTERNAL_ERROR`; nunca un detalle parcial presentado como completo.
- Perfil existente sin usuario en Auth no es posible por la FK; si ocurriera, `INTERNAL_ERROR`.

## Efectos secundarios

- Ninguno.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant DB as Supabase DB (sesión + RLS)
  participant Auth as Supabase Auth (admin, lectura)
  Note over Action,Service: La carga desde un Server Component aplica también sesión, users.manage y getUserSchema antes de invocar el servicio.
  Front->>Action: getUserAction({ userId })
  Action->>Action: validar sesión y users.manage
  alt sin sesión o sin users.manage
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else autorizado
    Action->>Zod: getUserSchema.safeParse({ userId })
    Zod-->>Action: input validado | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      Action->>Action: resolver canReadMember según members.manage
      Action->>Service: getUser(userId, canReadMember)
      Service->>DB: profiles por id
      alt perfil inexistente
        Service-->>Action: NOT_FOUND
      else perfil encontrado
        Service->>DB: user_roles → roles
        Service->>DB: members por profile_id (si members.manage)
        Service->>Auth: email por id
        Service-->>Action: UserDetail | INTERNAL_ERROR
      end
      Action-->>Front: ActionResult<UserDetail>
    end
  end
```

## Decisiones pendientes

1. **Omisión de `member` sin `members.manage`.** La ficha propone omitir la clave. Alternativa: exigir ambos permisos para ver el detalle (`FORBIDDEN` si falta `members.manage`). Confirmar con el equipo.
2. **Lectura de nombres de rol.** Misma observación que en [`Contrato_listUsers.md`](./Contrato_listUsers.md): hoy depende de que quien consulta tenga también `roles.manage` (lo tiene `admin`).
