# listUsers — Listar usuarios

| Campo      | Valor                                                                       |
| ---------- | --------------------------------------------------------------------------- |
| HU         | [`HU-USUARIOS-002`](../../Historias_de_usuarios/usuarios/HU_listar_usuarios.md) |
| Action     | `src/actions/users/listUsers.action.ts` (`listUsersAction`)                 |
| Schema     | `src/core/schemas/users/listUsers.schema.ts` (`listUsersSchema`)            |
| Servicio   | `src/core/services/users/listUsers.service.ts`                              |
| Permiso    | `users.manage`                                                              |
| Transporte | Server Action; no existe un Route Handler equivalente. La carga inicial puede invocar el servicio desde un Server Component, pero debe ejecutar antes el mismo control de sesión, permiso y `listUsersSchema` |

## Uso desde el front

| Import             | Ruta                                          | Para qué                                                                                     |
| ------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `listUsersAction`  | `src/actions/users/listUsers.action.ts`       | Consulta el listado con búsqueda y filtros                                                   |
| `ActionResult<T>`  | `src/core/types/action-result.ts`             | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `UserListItem`     | `src/core/types/users/listUsers.types.ts`     | Tipo de cada fila de `data`                                                                  |
| `ListUsersInput`   | `src/core/schemas/users/listUsers.schema.ts`  | Tipo del input de filtros (solo el tipo)                                                     |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio y el schema son del back.

```tsx
const result = await listUsersAction({ search, roleCode, status });

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data: UserListItem[]
```

## Input

Todos los campos son opcionales; sin input devuelve todas las cuentas.

| Campo      | Tipo                                  | Reglas                                                   | Requerido |
| ---------- | ------------------------------------- | -------------------------------------------------------- | --------- |
| `search`   | `string`                              | `trim`, máx. 100; vacío equivale a no enviar             | No        |
| `roleCode` | `"admin" \| "member"`                 | Filtra cuentas que **tienen** ese rol                    | No        |
| `status`   | `"pending" \| "active" \| "inactive"` | Filtra por `profiles.status`                             | No        |

`search` coincide (sin distinguir mayúsculas ni acentos, por contenido) con `name`, `last_name` o email. Los filtros se combinan con AND.

El front envía `"all"` para cualquiera de los filtros de rol o estado cuando no limita ese criterio; `listUsersSchema` lo normaliza a un filtro omitido antes de llamar al Servicio. La interfaz inicia con todos los roles y todos los estados, para que las cuentas `pending` recién creadas sean visibles.

```json
{ "search": "pérez", "roleCode": "member", "status": "active" }
```

## Éxito

`ActionResult<UserListItem[]>`

```ts
type UserListItem = {
  id: string;
  name: string;
  lastName: string;
  email: string;
  roles: { code: string; name: string }[]; // todos los roles asignados
  status: "pending" | "active" | "inactive";
};
```

```json
{
  "ok": true,
  "data": [
    {
      "id": "uuid",
      "name": "Ana",
      "lastName": "Pérez",
      "email": "ana@cooperativa.test",
      "roles": [{ "code": "member", "name": "Socio" }],
      "status": "active"
    }
  ],
  "message": "Usuarios consultados"
}
```

- Una fila por cuenta, aunque tenga varios roles (criterio 7).
- Si se filtra por rol, cada fila sigue mostrando **todos** sus roles, no solo el filtrado.
- Orden: `last_name`, `name` ascendente.
- La interfaz muestra el nombre como `last_name name`; el email se conserva para permitir la búsqueda por email, pero no se presenta como columna del listado.
- Lista vacía es un éxito con `data: []`.
- Los campos se seleccionan explícitamente: nunca se devuelve `document_number`, contraseña, hash, tokens ni otro dato de `auth.users` salvo `email` (criterio 13).
- Las acciones Editar y cambiar estado pertenecen a la interfaz; cambiar estado invoca [`Contrato_changeUserStatus.md`](./Contrato_changeUserStatus.md). El listado no modifica cuentas.

## Errores

| code               | Cuándo                                          | message                                     |
| ------------------ | ----------------------------------------------- | ------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                   | Necesitas iniciar sesión para continuar     |
| `FORBIDDEN`        | Sesión sin `users.manage`                       | No tienes permiso para realizar esta acción |
| `VALIDATION_ERROR` | Falla `listUsersSchema` (valor de filtro fuera del dominio, `search` > 100) | Datos inválidos |
| `INTERNAL_ERROR`   | Falla de lectura en DB o Auth                   | Error inesperado. Inténtalo de nuevo        |

No hay `NOT_FOUND` ni `CONFLICT`. `fieldErrors` solo con `VALIDATION_ERROR`.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Validación por capa

Orden: **sesión → permiso → Zod → Servicio**.

- **Action:** sesión, `has_permission('users.manage')`, `listUsersSchema.safeParse`.
- **Servicio:**
  1. Lee `profiles` con sus `user_roles` y `roles` (cliente de sesión; aplica `status` y `roleCode` en la consulta).
  2. Obtiene los emails desde Auth (`createAdminClient()`, solo lectura) y los une por `id`.
  3. Aplica `search` sobre el conjunto unido, porque el email no está en las tablas públicas.
- **Server Component:** no debe invocar el servicio con parámetros sin validar ni omitir la autorización. Debe validar el input con el mismo `listUsersSchema` y comprobar sesión y `users.manage` antes de llamar al servicio; la Action y la página pueden reutilizar una función de aplicación común para evitar duplicar reglas.
- **Base de datos (RLS):** `profiles_select_admin` y `user_roles_select_admin` (`users.manage`). El nombre/código del rol se lee de `roles`, cuya política `roles_manage` exige `roles.manage` (ver decisiones pendientes).

## Efectos en Auth y base de datos

- Solo lectura. No modifica Auth ni tablas.
- `createAdminClient()` se usa únicamente para leer `id` y `email` de `auth.users`; el resto del objeto de Auth se descarta en el servicio y nunca llega a la Action.

## Consistencia ante fallos

- Operación de lectura: sin efectos que revertir.
- Si falla la lectura de perfiles **o** la de emails, se devuelve `INTERNAL_ERROR`. No se devuelve un listado incompleto (por ejemplo, filas sin email).
- Una cuenta que existe en `profiles` pero no en Auth no puede darse por las FK (`profiles.id → auth.users.id`); si ocurriera, se trata como inconsistencia y devuelve `INTERNAL_ERROR`.

## Efectos secundarios

- Ninguno. No usa caché persistente; cada consulta refleja el estado actual.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant DB as Supabase DB (sesión + RLS)
  participant Auth as Supabase Auth (admin, lectura)
  Note over Action,Service: La carga desde un Server Component aplica también sesión, users.manage y listUsersSchema antes de invocar el servicio.
  Front->>Action: listUsersAction(input)
  Action->>Action: validar sesión y users.manage
  alt sin sesión o sin users.manage
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else autorizado
    Action->>Zod: listUsersSchema.safeParse(input)
    Zod-->>Action: filters | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      Action->>Service: listUsers(filters)
      Service->>DB: profiles + user_roles + roles (status, roleCode)
      Service->>Auth: emails por id
      Service->>Service: unir, aplicar search, ordenar
      Service-->>Action: UserListItem[] | INTERNAL_ERROR
      Action-->>Front: ActionResult<UserListItem[]>
    end
  end
```

## Decisiones pendientes

1. **Origen del email y búsqueda por email.** `profiles` no guarda el email. Esta ficha asume el enfoque más simple para el MVP: leer emails por la API de administración de Auth y filtrar en memoria. Es válido para un volumen pequeño. Alternativas si crece: función SQL `SECURITY DEFINER` que exponga `id, email` solo con `users.manage`, o copiar el email a `profiles` (ambas requieren migración).
2. **Paginación.** La HU no la pide; el contrato devuelve todo el conjunto. Definir límite o paginación si el padrón crece.
3. **Lectura de nombres de rol.** Con las políticas actuales, un usuario con `users.manage` pero sin `roles.manage` no puede leer `roles` de otras cuentas (`roles_select_assigned` solo cubre los roles propios). Hoy `admin` tiene ambos permisos, así que funciona. Decidir si se exige `roles.manage` o se agrega una política de lectura del catálogo básico.
4. **Tamaño del padrón.** Se obtiene el email con `auth.admin.listUsers` paginado y se unen solo en servidor; el resultado sigue sin paginación de interfaz. Agregar paginación del listado cuando el volumen lo requiera.
