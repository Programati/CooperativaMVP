# createUser — Crear usuario

| Campo      | Valor                                                                      |
| ---------- | -------------------------------------------------------------------------- |
| HU         | [`HU-USUARIOS-001`](../../Historias_de_usuarios/usuarios/HU_crear_usuario.md) |
| Action     | `src/actions/users/createUser.action.ts` (`createUserAction`)              |
| Schema     | `src/core/schemas/users/createUser.schema.ts` (`createUserSchema`)         |
| Servicio   | `src/core/services/users/createUser.service.ts`                            |
| Permiso    | `users.manage`; si los roles incluyen `member`, además `members.manage`    |
| Transporte | Server Action; no existe un Route Handler equivalente                      |

## Uso desde el front

| Import              | Ruta                                           | Para qué                                                                                     |
| ------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `createUserAction`  | `src/actions/users/createUser.action.ts`       | Crea la cuenta                                                                               |
| `ActionResult<T>`   | `src/core/types/action-result.ts`              | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `CreateUserData`    | `src/core/types/users/createUser.types.ts`     | Tipo de `data` en el caso de éxito (`userId`, `temporaryPassword`)                           |
| `CreateUserInput`   | `src/core/schemas/users/createUser.schema.ts`  | Tipo del input del formulario (solo el tipo)                                                 |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio es del back y no se importa en componentes cliente.

```tsx
const result = await createUserAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data.temporaryPassword: mostrar UNA sola vez; no guardar en estado persistente,
// localStorage, URL ni logs. Al cerrar el diálogo se descarta.
```

## Input

| Campo                   | Tipo                     | Reglas                                                                                      | Requerido                  |
| ----------------------- | ------------------------ | ------------------------------------------------------------------------------------------- | -------------------------- |
| `email`                 | `string`                 | `trim`, formato de email válido                                                             | Sí                         |
| `name`                  | `string`                 | `trim`, 2–50 caracteres (`profiles_name_length`)                                            | Sí                         |
| `lastName`              | `string`                 | `trim`, 2–50 caracteres (`profiles_last_name_length`)                                       | Sí                         |
| `phone`                 | `string \| null`         | `trim`, máx. 30 caracteres; cadena vacía se normaliza a `null`                              | No                         |
| `roles`                 | `("admin" \| "member")[]` | Mínimo 1, sin duplicados                                                                    | Sí                         |
| `member`                | `object`                 | Obligatorio si `roles` incluye `member`; no permitido en caso contrario                     | Condicional                |
| `member.memberNumber`   | `string`                 | `trim`, 1–30 caracteres (`members_member_number_length`)                                    | Sí, dentro de `member`     |
| `member.documentNumber` | `string`                 | `trim`, 6–20 caracteres (`members_document_number_length`)                                  | Sí, dentro de `member`     |

La contraseña **no es input**: la genera el servidor. Las reglas de Zod deben ser al menos tan estrictas como los `CHECK` de `01_schema.sql`, porque `handle_new_user` rechaza el alta de Auth si el perfil no cumple.

```json
{
  "email": "socio@cooperativa.test",
  "name": "Ana",
  "lastName": "Pérez",
  "phone": "+54 379 4000000",
  "roles": ["member"],
  "member": { "memberNumber": "S-0001", "documentNumber": "30111222" }
}
```

## Éxito

`ActionResult<CreateUserData>`, con `CreateUserData = { userId: string; temporaryPassword: string }`

```json
{
  "ok": true,
  "data": { "userId": "uuid", "temporaryPassword": "********" },
  "message": "Usuario creado"
}
```

La contraseña temporal solo existe en esta respuesta. No se persiste en ninguna tabla, no se registra en logs y no hay operación para volver a consultarla.

## Errores

| code               | Cuándo                                                                                                                                         | message                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                                                                                                                  | Necesitas iniciar sesión para continuar                   |
| `FORBIDDEN`        | Falta `users.manage`, o los roles incluyen `member` y falta `members.manage`                                                                   | No tienes permiso para realizar esta acción               |
| `VALIDATION_ERROR` | Falla `createUserSchema` (incluye `member` ausente con rol `member`, o presente sin él)                                                        | Datos inválidos                                           |
| `CONFLICT`         | Email ya usado en Auth; `member_number` o `document_number` ya usados; un rol no existe o está inactivo (`is_active = false`)                  | Específico: "Ya existe un usuario con ese correo", "Ya existe un socio con ese número de socio / documento", "Rol no disponible" |
| `INTERNAL_ERROR`   | Falla de Auth, de las tablas públicas o del sistema (incluye fallas en la compensación)                                                        | Error inesperado. Inténtalo de nuevo                      |

`fieldErrors` solo con `VALIDATION_ERROR`. En `CONFLICT` el mensaje específico indica qué dato choca, sin devolver el valor de otras cuentas.

## Validación por capa

Orden: **sesión → permiso → Zod → permiso de socio → Servicio**.

- **Action:** sesión (`UNAUTHORIZED`), `has_permission('users.manage')` (`FORBIDDEN`), luego `createUserSchema.safeParse`.
- **Permiso de socio:** si `roles` incluye `member`, `has_permission('members.manage')`; si falta, `FORBIDDEN` antes de cualquier cambio.
- **Servicio, comprobaciones previas (solo lectura, con el cliente de sesión):**
  1. Los roles pedidos existen y están activos (`roles.code`, `is_active`).
  2. `member_number` y `document_number` no existen en `members` (consulta previa para evitar crear la cuenta de Auth en vano).
- **Base de datos (RLS):** las escrituras usan el cliente de sesión del administrador: `user_roles_insert_admin` (`users.manage`), `members_insert_admin` (`members.manage`), `profiles_update_admin` (`users.manage`). Los `UNIQUE` y `CHECK` son la autoridad final ante carreras.

## Efectos en Auth y base de datos

| Paso | Dónde                       | Qué                                                                                                                                        | Cliente         |
| ---- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| 1    | Auth                        | `admin.createUser`: email confirmado, contraseña temporal, `user_metadata` `{ name, last_name, phone }`, `app_metadata` con la marca de cambio obligatorio | `createAdminClient()` |
| 2    | `profiles` (trigger)        | `on_auth_user_created` crea el perfil en `pending`                                                                                          | Trigger         |
| 3    | `user_roles`                | Inserta una fila por rol                                                                                                                    | Sesión (RLS)    |
| 4    | `members` (si hay `member`) | Inserta `{ profile_id, member_number, document_number, is_active: true }`                                                                   | Sesión (RLS)    |
| 5    | `profiles`                  | `status = 'active'` (**último paso**)                                                                                                       | Sesión (RLS)    |

La marca de cambio obligatorio se fija en el mismo `createUser` de Auth (paso 1) para que no exista ninguna ventana en la que la cuenta esté activa sin la marca. El usuario podrá iniciar sesión solo cuando el paso 5 termine, y deberá cambiar la contraseña según [`Contrato_changeTemporaryPassword.md`](./Contrato_changeTemporaryPassword.md).

## Consistencia ante fallos

Auth y las tablas públicas no comparten transacción. El contrato garantiza estas invariantes:

1. **La cuenta se activa al final.** Mientras el perfil esté `pending`, `signIn` devuelve `FORBIDDEN` y las políticas RLS no le dan acceso: una creación incompleta nunca deja un perfil `active` sin roles ni socio (criterio 9).
2. **Nunca se informa éxito parcial.** Cualquier falla en los pasos 3–5 devuelve error y no entrega la contraseña.
3. **Compensación en orden inverso a la creación:** si falla el paso 3, 4 o 5 → borrar la fila de `members` (si se creó; debe ir primero porque `members.profile_id` es `on delete restrict`) y luego `admin.deleteUser` (cascada a `profiles` y `user_roles`).
4. **Si la compensación falla:** la cuenta queda `pending` (sin acceso), se devuelve `INTERNAL_ERROR` y se registra en servidor `userId` y la etapa fallida (sin contraseña ni datos sensibles) para limpieza manual. Mientras exista, el email figura como usado y un reintento devuelve `CONFLICT`.
5. **Carreras:** si dos altas chocan en `member_number`/`document_number`, gana la primera por `UNIQUE`; la segunda se compensa y devuelve `CONFLICT`.
6. **Respuesta perdida:** si el usuario se creó y activó pero la respuesta con `temporaryPassword` no llega al navegador, el administrador no puede recuperar esa contraseña y un reintento choca con `CONFLICT`. Antes de implementar debe definirse un flujo seguro de reemisión/restablecimiento o cambiar el mecanismo de entrega (por ejemplo, invitación).

## Efectos secundarios

- Crea un usuario en `auth.users` y su perfil; asigna roles; crea `members` si corresponde.
- Usa `createAdminClient()` únicamente para crear y, en compensación, borrar el usuario de Auth. Nunca para leer/escribir tablas de negocio.
- La Action invalida la caché de las vistas de usuarios.
- No escribe la contraseña en logs, ni en `console`, ni en el payload de errores.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant Auth as Supabase Auth
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: createUserAction(input)
  Action->>Action: validar sesión y users.manage
  alt sin sesión o sin users.manage
    Action-->>Front: ActionResult<UNAUTHORIZED | FORBIDDEN>
  else autorizado
    Action->>Zod: createUserSchema.safeParse(input)
    Zod-->>Action: data | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      alt roles incluye member y falta members.manage
        Action-->>Front: ActionResult<FORBIDDEN>
      else autorizado o no requiere permiso de socio
        Action->>Service: createUser(data)
        Service->>DB: leer roles activos y unicidad de socio
        Service->>Auth: createUser(email, contraseña temporal, metadata)
        Auth-->>DB: trigger crea profiles (pending)
        Service->>DB: insertar user_roles
        Service->>DB: insertar members (si hay rol member)
        Service->>DB: profiles.status = active
        Service-->>Service: si falla: borrar members + deleteUser
        Service-->>Action: userId + contraseña temporal | CONFLICT / INTERNAL_ERROR
        Action-->>Front: ActionResult<CreateUserData>
      end
    end
  end
```

## Decisiones pendientes

1. **Política de contraseña temporal.** Propuesta: 16 caracteres generados con CSPRNG (`crypto.randomBytes`), alfabeto sin caracteres ambiguos, que cumpla la política de contraseñas configurada en Supabase Auth. Falta confirmar longitud y alfabeto.
2. **Dónde vive la marca de cambio obligatorio.** Se usa `app_metadata.must_change_password = true`, escrito solo con la clave de servicio. Su uso en `signIn`, layouts y RLS se define en [`Contrato_changeTemporaryPassword.md`](./Contrato_changeTemporaryPassword.md).
3. **Mecanismo de atomicidad de las tablas públicas.** Este contrato asume compensación en el servicio, que funciona con el esquema actual. Alternativa más fuerte: una función SQL `SECURITY INVOKER` que haga los pasos 3–5 en una sola transacción (requiere nueva migración). Si se adopta, la compensación se reduce a borrar el usuario de Auth.
4. **Lectura del catálogo de roles.** Las políticas actuales solo dejan leer `roles` con `roles.manage` (o los propios roles asignados). Hoy el rol `admin` tiene ambos permisos; si se creara un perfil con `users.manage` sin `roles.manage`, este paso fallaría. Decidir si se exige `roles.manage` o se agrega una política de lectura.
5. **Limpieza de cuentas `pending` huérfanas** tras compensación fallida: procedimiento manual o tarea de mantenimiento.
6. **Entrega de la contraseña temporal.** Definir el flujo de reemisión/restablecimiento para el caso de respuesta perdida antes de implementar el alta; no se debe guardar ni volver a consultar la contraseña original.
