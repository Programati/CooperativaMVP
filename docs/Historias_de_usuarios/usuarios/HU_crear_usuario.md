# HU-USUARIOS-001 — Crear usuario

> Estado: Parcialmente implementado

## Historia

Como **administrador**, quiero **crear una cuenta, asignarle un único rol (administrador o socio) y registrar sus datos de perfil**, para **dar acceso a las personas que forman parte de la cooperativa**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta crear un usuario, entonces recibe `UNAUTHORIZED` y no se realizan cambios.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta crear un usuario, entonces recibe `FORBIDDEN` y no se realizan cambios.
3. Dado un administrador autorizado, cuando accede a **Administración → Usuarios**, entonces puede crear ambos tipos desde un único formulario que valida email, nombre, apellido y teléfono conforme a las restricciones del modelo, y exige elegir exactamente un rol activo: `admin` o `member`.
4. Dado que el rol elegido es `member`, cuando se crea la cuenta, entonces también se registran número de socio y documento válidos y no utilizados, y se crea un único registro `members` vinculado al perfil. La cuenta y el socio quedan activos.
5. Dado que el rol elegido es `admin`, cuando se crea la cuenta, entonces no se solicitan ni se crean datos o registro de socio.
6. Dado que el formulario recibe ambos roles o datos de socio para un administrador, cuando se valida, entonces responde `VALIDATION_ERROR` y no realiza cambios.
7. Cuando la creación termina correctamente, entonces el perfil queda con estado `active`, solo el rol elegido está asignado y el usuario recibe una contraseña temporal generada por el sistema. La pantalla muestra el correo y la clave una sola vez e incluye un botón **Copiar contraseña** con confirmación; si copiar falla, informa el error y deja la clave seleccionable. No se guarda en almacenamiento persistente ni se registra en logs. El usuario debe cambiarla antes de acceder al área protegida, según [`HU-AUTH-003`](../auth/HU_cambiar_contrasena_temporal.md).
8. Dado un email, número de socio o documento ya utilizado, cuando se intenta crear la cuenta, entonces recibe `CONFLICT` y no queda una cuenta activa incompleta.
9. Dada una falla en cualquier etapa de la creación, cuando la operación termina, entonces no se informa éxito ni queda un perfil activo sin sus roles requeridos o, si corresponde, sin su registro de socio.
10. Cuando la creación termina, entonces el administrador no puede recuperar la contraseña temporal original; si se pierde, puede emitir una nueva bajo los permisos requeridos y el usuario debe cambiarla antes de acceder a datos protegidos.

## Fuera de alcance

- Registro público de usuarios.
- Crear roles o modificar sus permisos.
- Cargar o vincular facturas; se gestionan desde la sección Facturas.
- Recuperar la contraseña original o restablecer una contraseña permanente fuera del flujo de reemisión temporal.
- Eliminar físicamente usuarios.

## Alcance actual y pendientes

- **Permisos:** se requiere `users.manage`; para asignar `admin` también `roles.manage`, y para crear un socio también `members.manage`. El rol `admin` del seed tiene esos permisos.
- **Control de permisos:** la Action valida estos permisos y la base de datos los hace cumplir mediante RLS y triggers.
- **Bootstrap:** el primer administrador se crea manualmente; esta operación presupone que ya existe un administrador activo autorizado.
- **Implementado:** el backend crea la cuenta y el perfil `pending`, asigna el rol único y activa el perfil mediante la RPC transaccional; `register_member()` registra socios. La contraseña temporal se puede reemitir sin recuperar la anterior y el cambio obligatorio tiene Action, schema y service.
- **Implementado en el front:** formulario único de alta, campos condicionales por rol, confirmación con botón para copiar la contraseña temporal y ruta/formulario `/cambiar-contrasena`; las áreas `/admin` y `/portal` redirigen si el cambio sigue pendiente.
- **Pendiente:** listado de usuarios e integración de la reemisión temporal desde ese listado; validar los flujos de extremo a extremo con Supabase.

## Decisiones pendientes

- Crear la interfaz de listado y reemisión temporal, reutilizando la confirmación de contraseña con botón para copiar.
- Validar los flujos de error y respuesta perdida contra una instancia Supabase de desarrollo.

## Referencias

- Contrato: [`Contrato_createUser.md`](../../Contratos/users/Contrato_createUser.md).
- HU relacionada: [`HU_cambiar_contrasena_temporal.md`](../auth/HU_cambiar_contrasena_temporal.md).
- Esquema de perfiles, roles y socios: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Creación automática de perfiles y protección de estado: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql) y [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Permisos y acceso RLS: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql) y [`seed`](../../../supabase/migrations/20261126031441_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–10     | `pnpm build` y `pnpm lint`; falta prueba de extremo a extremo con Supabase | Parcial | 2026-11-27 |
