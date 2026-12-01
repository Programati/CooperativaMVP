# createUser — Crear usuario

| Campo      | Valor                                                                               |
| ---------- | ----------------------------------------------------------------------------------- |
| HU         | [`HU-USUARIOS-001`](../../Historias_de_usuarios/usuarios/HU_crear_usuario.md)       |
| Action     | `src/actions/users/createUser.action.ts` (`createUserAction`)                       |
| Schema     | `src/core/schemas/users/createUser.schema.ts` (`createUserSchema`)                  |
| Servicio   | `src/core/services/users/createUser.service.ts`                                     |
| Permiso    | `users.manage`; además `roles.manage` para `admin` o `members.manage` para `member` |
| Transporte | Server Action; no existe un Route Handler equivalente                               |

## Sección del front

Un único formulario en **Administración → Usuarios → Crear usuario** sirve para dar de alta
administradores y socios. El formulario pide los datos comunes y una sola opción de rol:
`admin` o `member`.

- **Administrador:** email, nombre, apellido y teléfono opcional. No tiene campos de socio en
  este modelo.
- **Socio:** los mismos datos comunes, más número de socio y número de documento obligatorios.
- **Facturas:** no se cargan ni se vinculan desde este formulario. Se gestionan en la sección
  Facturas, donde se selecciona al socio por su número de socio.

Esta acción presupone que ya existe un administrador activo autorizado. El primer administrador
se crea manualmente durante el bootstrap de la base; esta acción se usa para los siguientes.

Al finalizar el alta, la pantalla de confirmación muestra el correo de la cuenta y la contraseña
temporal una sola vez. Incluye un botón **Copiar contraseña** que copia únicamente esa clave al
portapapeles y confirma el resultado; si el navegador no permite copiar, la clave queda seleccionable
y se informa el error. El administrador debe compartirla por un canal seguro. La clave no se guarda
en almacenamiento persistente ni se incluye en logs.

## Uso desde el front

| Import             | Ruta                                          | Para qué                                                                                     |
| ------------------ | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `createUserAction` | `src/actions/users/createUser.action.ts`      | Crea la cuenta                                                                               |
| `reissueTemporaryPasswordAction` | `src/actions/users/reissueTemporaryPassword.action.ts` | Emite una nueva contraseña temporal para una cuenta autorizada |
| `ReissueTemporaryPasswordInput` | `src/core/schemas/users/reissueTemporaryPassword.schema.ts` | Valida el usuario objetivo |
| `ActionResult<T>`  | `src/core/types/action-result.ts`             | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `CreateUserData`   | `src/core/types/users/createUser.types.ts`    | Tipo de `data` en el caso de éxito (`userId`, `temporaryPassword`)                           |
| `CreateUserInput`  | `src/core/schemas/users/createUser.schema.ts` | Tipo del input del formulario (solo el tipo)                                                 |
| `ReissueTemporaryPasswordData` | `src/core/types/users/reissueTemporaryPassword.types.ts` | Datos de la nueva contraseña temporal |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El Servicio es del back y no se importa en componentes cliente.

```tsx
const result = await createUserAction(input);

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return;
}

// result.data.temporaryPassword: mostrar UNA sola vez; no guardar en estado persistente,
// localStorage, URL ni logs. Al salir de la pantalla se descarta.
```

## Input

| Campo                   | Tipo                  | Reglas                                                               | Requerido     |
| ----------------------- | --------------------- | -------------------------------------------------------------------- | ------------- |
| `email`                 | `string`              | `trim`, formato válido; único en Auth                                | Sí            |
| `name`                  | `string`              | `trim`, 2–50 caracteres (`profiles_name_length`)                     | Sí            |
| `lastName`              | `string`              | `trim`, 2–50 caracteres (`profiles_last_name_length`)                | Sí            |
| `phone`                 | `string \| null`      | `trim`, máx. 30 caracteres; cadena vacía se normaliza a `null`       | No            |
| `role`                  | `"admin" \| "member"` | Una sola opción; no se permite asignar ambos roles en esta operación | Sí            |
| `member`                | `object`              | Obligatorio si `role = "member"`; no permitido si `role = "admin"`   | Condicional   |
| `member.memberNumber`   | `string`              | `trim`, 1–30 caracteres (`members_member_number_length`); único      | Sí para socio |
| `member.documentNumber` | `string`              | `trim`, 6–20 caracteres (`members_document_number_length`); único    | Sí para socio |

La contraseña y el estado del perfil **no son input**: el servidor genera una contraseña temporal
y el perfil se crea en `pending`, para activarse solo cuando Auth confirma el cambio de esa contraseña. Las reglas de Zod
deben ser al menos tan estrictas como los `CHECK` de
`20261126031431_tables_and_constraints.sql`, porque `handle_new_user` rechaza el alta de Auth si
el perfil no cumple.

```json
{
  "email": "socio@cooperativa.test",
  "name": "Ana",
  "lastName": "Pérez",
  "phone": "+54 379 4000000",
  "role": "member",
  "member": { "memberNumber": "S-0001", "documentNumber": "30111222" }
}
```

Para un administrador se envían los mismos campos comunes, `role: "admin"` y **sin** `member`:

```json
{
  "email": "admin@cooperativa.test",
  "name": "Ana",
  "lastName": "Pérez",
  "phone": null,
  "role": "admin"
}
```

No se reciben números, períodos ni archivos de factura.

## Éxito

`ActionResult<CreateUserData>`, con `CreateUserData = { userId: string; temporaryPassword: string }`

```json
{
  "ok": true,
  "data": { "userId": "uuid", "temporaryPassword": "********" },
  "message": "Usuario creado"
}
```

La contraseña temporal solo existe en esta respuesta. No se persiste en ninguna tabla ni se
registra en logs. No se puede recuperar la contraseña emitida anteriormente; si se pierde, se
genera otra mediante la operación de reemisión.

## Reemisión de contraseña temporal

`reissueTemporaryPasswordAction({ userId })` devuelve un nuevo `temporaryPassword` una sola vez.
Solo puede usarla un administrador con `users.manage` y el permiso del rol objetivo (`roles.manage`
para `admin`, `members.manage` para `member`; si una cuenta heredada tiene ambos, requiere ambos).
No permite reemitir la propia contraseña ni operar sobre cuentas inactivas o que ya completaron el
cambio obligatorio. La reemisión genera otra clave aleatoria, obliga nuevamente al cambio y no
consulta ni devuelve la clave anterior.

Si una etapa falla, el perfil conserva `must_change_password = true`; el usuario no recupera acceso
a los datos protegidos. El administrador puede solicitar otra reemisión.

La Action devuelve `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT` o `INTERNAL_ERROR`;
un `userId` inválido devuelve `VALIDATION_ERROR` con `fieldErrors`. La reemisión no se permite
para una cuenta inactiva, una cuenta cuyo cambio obligatorio ya se completó ni la propia cuenta
del administrador.

## Errores

| code               | Cuándo                                                                                                                             | message                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `UNAUTHORIZED`     | No hay sesión                                                                                                                      | Necesitas iniciar sesión para continuar               |
| `FORBIDDEN`        | Falta `users.manage`; para `admin`, falta `roles.manage`; para `member`, falta `members.manage`                                    | No tienes permiso para realizar esta acción           |
| `VALIDATION_ERROR` | Falla `createUserSchema` (rol ausente, datos inválidos o `member` no corresponde al rol elegido)                                   | Datos inválidos                                       |
| `CONFLICT`         | Email ya usado en Auth; si es `member`, número de socio/documento ya usados; rol de sistema no disponible o perfil ya provisionado | Mensaje específico sin revelar datos de otras cuentas |
| `INTERNAL_ERROR`   | Falla de Auth, de la transacción de finalización o del sistema (incluye fallas en la compensación)                                 | Error inesperado. Inténtalo de nuevo                  |

`fieldErrors` solo con `VALIDATION_ERROR`. En `CONFLICT` el mensaje específico indica qué dato choca, sin devolver el valor de otras cuentas.

## Validación por capa

Orden: **sesión → `users.manage` → Zod → permiso según rol → Servicio**.

- **Action:** sesión (`UNAUTHORIZED`) y `has_permission('users.manage')` (`FORBIDDEN`), luego
  `createUserSchema.safeParse`.
- **Permiso según rol:** si `role = 'admin'`, requiere `roles.manage`; si `role = 'member'`,
  requiere `members.manage`. Si falta, devuelve `FORBIDDEN` antes de crear la cuenta.
- **Servicio, comprobaciones previas (solo lectura, con el cliente de sesión):**
  1. El rol de sistema elegido existe y está activo.
  2. Solo para `member`, `member_number` y `document_number` no existen en `members` (consulta
     previa de experiencia; los constraints siguen siendo la autoridad ante carreras).
- **Base de datos (RLS):** el rol `admin` se asigna con el cliente de sesión y requiere
  `users.manage`; el trigger `protect_user_roles` exige además `roles.manage`. El rol `member` y
  la fila en `members` se crean mediante `register_member()`: la migración no permite insertar
  directamente en `members`. La asignación del rol y, si aplica, la creación del socio forman
  parte de una única transacción; el perfil permanece `pending` hasta que Auth confirme el cambio
  de contraseña.

## Efectos en Auth y base de datos

| Paso | Dónde                           | Qué                                                                                                                                                                                                                    | Cliente               |
| ---- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| 1    | Auth                            | `admin.createUser`: email confirmado, contraseña temporal, datos comunes en `user_metadata` y `app_metadata` con `status: pending` y `must_change_password: true`                                                      | `createAdminClient()` |
| 2    | `profiles` (trigger)            | `on_auth_user_created` crea el perfil `pending` y copia `must_change_password` a la columna del perfil                                                                                                                 | Trigger               |
| 3    | DB (transacción, RPC requerida) | `provision_user(userId, role, member?)`: exige perfil `pending` sin roles ni fila de socio; para `admin`, inserta solo ese rol; para `member`, llama a `register_member()`; conserva `profiles.status = 'pending'` | Sesión (RLS)          |
| 4    | Auth trigger                   | Cuando Auth confirma el cambio real de contraseña, `handle_password_changed()` elimina la marca y promueve el perfil `pending` a `active` | Trigger               |

`provision_user()` se agrega en la migración
`20261127001100_user_provisioning_and_password_change.sql`; la migración
`20261201020000_keep_user_pending_until_first_password_change.sql` conserva el estado `pending`
hasta el cambio real de contraseña. La RPC es `SECURITY INVOKER` y se ejecuta
con el contexto de la sesión para que RLS y los triggers apliquen los permisos. Así, las escrituras
públicas se confirman todas juntas o ninguna. No se insertan facturas en esta operación.

La marca se establece en Auth al crear la cuenta y el trigger la copia a
`profiles.must_change_password`. El acceso de primer ingreso y el cambio obligatorio se detallan
en [`Contrato_changeTemporaryPassword.md`](./Contrato_changeTemporaryPassword.md).

## Consistencia ante fallos

Auth y las tablas públicas no comparten transacción. El contrato garantiza estas invariantes:

1. **Un único rol.** Cada alta termina con `admin` o con `member`, nunca con ambos. `provision_user()` solo acepta un perfil `pending` que todavía no tenga roles ni fila de socio; para un socio, `register_member()` asigna el rol y crea la fila en la misma transacción.
2. **Activación tras el primer cambio.** La RPC conserva el perfil `pending`, incluso cuando la provisión terminó. El trigger de Auth lo activa únicamente al confirmar que la contraseña temporal cambió realmente.
3. **No hay éxito parcial.** Si falla la RPC, todas sus escrituras públicas se revierten; no queda una cuenta provisionada sin el rol o los datos de socio requeridos. Mientras permanece `pending`, solo puede completar el cambio obligatorio; RLS bloquea sus datos de negocio.
4. **Compensación de Auth:** después de una falla confirmada de la RPC, `admin.deleteUser` elimina la cuenta de Auth y el perfil pendiente en cascada. No se intenta borrar directamente `members`, que no permite `DELETE` y restringe el borrado del perfil.
5. **Falla al compensar:** si el borrado en Auth falla, el perfil permanece `pending` porque la transacción de finalización se revirtió. Se devuelve `INTERNAL_ERROR` y se registra `userId` y etapa fallida, sin contraseña ni datos sensibles.
6. **Resultado ambiguo de la RPC:** ante una pérdida de conexión no se debe borrar Auth a ciegas; primero hay que reconciliar por `userId` si la transacción confirmó sus cambios.
7. **Carreras:** los `UNIQUE` de Auth y de `members` son la autoridad final. Un choque de email, número de socio o documento devuelve `CONFLICT` sin dejar una cuenta activa incompleta.
8. **Respuesta perdida:** si el alta terminó pero la respuesta con `temporaryPassword` no llega al navegador, el administrador no puede recuperar esa contraseña. Puede solicitar una nueva temporal con la Action de reemisión.

## Efectos secundarios

- Crea un usuario en `auth.users` y su perfil; asigna el único rol elegido; crea `members` si corresponde.
- La cuenta se carga desde un único punto de **Administración → Usuarios**; el tipo elegido determina qué datos condicionales se solicitan.
- Usa `createAdminClient()` para crear y, en compensación, borrar el usuario de Auth; reemitir una contraseña temporal; y modificar `app_metadata` durante el cambio obligatorio. Nunca se usa para leer/escribir tablas de negocio.
- Los triggers de auditoría registran los cambios de perfil, rol y socio en `audit_logs`.
- La Action invalida la caché de las vistas de usuarios.
- No escribe la contraseña en logs, ni en `console`, ni en el payload de errores.
- No registra facturas; estas se asocian después desde el módulo Facturas.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  participant Auth as Supabase Auth
  participant DB as "Supabase DB (sesión + RLS)"
  Front->>Action: createUserAction(input)
  Action->>Action: validar sesión y users.manage
  alt sin sesión o falta users.manage
    Action-->>Front: ActionResult de error (UNAUTHORIZED | FORBIDDEN)
  else autorizado
    Action->>Zod: createUserSchema.safeParse(input)
    Zod-->>Action: data | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult de error (VALIDATION_ERROR)
    else input válido
      alt role = admin y falta roles.manage
        Action-->>Front: ActionResult de error (FORBIDDEN)
      else role = member y falta members.manage
        Action-->>Front: ActionResult de error (FORBIDDEN)
      else permiso según rol concedido
        Action->>Service: createUser(data)
        Service->>DB: comprobar rol y, solo para member, números únicos
        Service->>Auth: admin.createUser(email, contraseña temporal, metadata)
        Auth-->>DB: on_auth_user_created crea profiles (pending)
        Service->>DB: provision_user(userId, role, member?)
        Note over DB: Una transacción: exige perfil pending sin roles ni socio,<br/>asigna solo el rol elegido y conserva el perfil pending.
        alt la transacción falla
          DB-->>Service: error (rollback completo)
          Service->>Auth: admin.deleteUser(userId)
          Auth-->>Service: cuenta eliminada | error de compensación
          Service-->>Action: CONFLICT / INTERNAL_ERROR
        else transacción confirmada
          DB-->>Service: perfil pending, con rol y alta completa
          Service-->>Action: userId + contraseña temporal
        end
        Action-->>Front: ActionResult de éxito o error
        opt result.ok
          Front->>Front: mostrar contraseña temporal una sola vez
        end
      end
    end
  end
```

## Estado de implementación

El Action, schema y service de alta, reemisión y cambio obligatorio están implementados. La
migración `20261127001100_user_provisioning_and_password_change.sql` agrega `provision_user()`; la
migración `20261201020000_keep_user_pending_until_first_password_change.sql` conserva `pending`
hasta cambiar la contraseña y permite la lectura mínima de roles propios durante ese cambio. El front implementa el
formulario único en **Administración → Usuarios → Registrar usuario**, la confirmación con botón
para copiar la contraseña y la ruta **/cambiar-contrasena** con protección de las áreas privadas.
La vista de usuarios y la integración visual de la reemisión quedan pendientes.

## Estado y decisiones pendientes

1. **Política de contraseña temporal:** 16 caracteres generados con CSPRNG por `crypto.randomInt`, con mayúsculas, minúsculas, números y símbolos, excluyendo caracteres visualmente ambiguos. La configuración local de Supabase acepta esa longitud.
2. **Cambio obligatorio y RLS:** el backend permite leer únicamente los roles propios durante el cambio obligatorio; `/cambiar-contrasena` y la redirección de `/admin` y `/portal` están implementadas.
3. **Transacción de finalización:** `provision_user()` exige un perfil `pending` sin roles ni socio, aplica el rol único e invoca `register_member()` para socios. La activación ocurre después, al cambiar realmente la contraseña temporal; la compensación de Auth se hace después de confirmar el rollback.
4. **Permisos para crear administradores:** el actor requiere `users.manage` y `roles.manage`; el trigger `protect_user_roles` no permite asignar `admin` con `users.manage` solamente. El rol semilla `admin` tiene ambos permisos y el resto del catálogo.
5. **Bootstrap:** la primera cuenta administradora se crea manualmente según la migración seed; este contrato aplica a altas posteriores.
6. **Limpieza de cuentas `pending` huérfanas:** si falla el borrado compensatorio de Auth, queda pendiente un procedimiento manual o una tarea de mantenimiento.
7. **Reemisión:** la contraseña anterior nunca se guarda ni se recupera; la Action emite una clave nueva, obliga a cambiarla y solo la devuelve en esa respuesta.
8. **Interfaz de reemisión:** queda pendiente la vista/listado de usuarios desde donde elegir una cuenta y mostrar su nueva contraseña con el mismo flujo de copia.
