# HU-USUARIOS-001 — Crear usuario

> Estado: Borrador

## Historia

Como **administrador**, quiero **crear una cuenta activa, asignarle uno o más roles y registrar sus datos de socio cuando corresponda**, para **dar acceso a las personas que forman parte de la cooperativa**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta crear un usuario, entonces recibe `UNAUTHORIZED` y no se realizan cambios.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta crear un usuario, entonces recibe `FORBIDDEN` y no se realizan cambios.
3. Dado un administrador autorizado, cuando completa los datos requeridos, entonces el sistema valida el email, nombre, apellido y teléfono conforme a las restricciones del modelo, y requiere al menos un rol activo disponible (`admin` o `member`).
4. Dado que se incluye el rol `member`, cuando se crea la cuenta, entonces también se crea un único registro `members` vinculado al perfil, con `member_number` y `document_number` válidos y no utilizados. La cuenta y el registro de socio quedan activos.
5. Dado que no se incluye el rol `member`, cuando se crea la cuenta, entonces no se crea un registro `members`.
6. Dado que se asignan varios roles, cuando la creación termina, entonces todos quedan asignados. Si se asignan `admin` y `member`, se conserva la prioridad de acceso existente: `/admin`.
7. Cuando la creación termina correctamente, entonces el perfil queda con estado `active`, los roles seleccionados están asignados y el usuario recibe una contraseña temporal generada por el sistema. La contraseña se muestra al administrador una sola vez, no se registra en logs y debe cambiarse antes de acceder al área protegida, según [`HU-AUTH-003`](../auth/HU_cambiar_contrasena_temporal.md).
8. Dado un email, número de socio o documento ya utilizado, cuando se intenta crear la cuenta, entonces recibe `CONFLICT` y no queda una cuenta activa incompleta.
9. Dada una falla en cualquier etapa de la creación, cuando la operación termina, entonces no se informa éxito ni queda un perfil activo sin sus roles requeridos o, si corresponde, sin su registro de socio.
10. Cuando la creación termina, entonces el administrador no puede recuperar ni volver a consultar la contraseña temporal.

## Fuera de alcance

- Registro público de usuarios.
- Crear roles o modificar sus permisos.
- Recuperar o restablecer la contraseña de una cuenta ya creada.
- Eliminar físicamente usuarios.

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`; la creación del registro de socio requiere además `members.manage`. El rol `admin` recibe ambos permisos según el seed actual.
- **Permiso previsto:** igual al actual.
- **Implementado:** el trigger `on_auth_user_created` crea un perfil en estado `pending`; el CRUD todavía debe completar la activación, asignación de roles y, cuando aplique, creación del socio.
- **Pendiente:** implementar la operación, la generación y entrega de la contraseña temporal, el cambio obligatorio en el primer acceso y el manejo de fallas parciales entre Supabase Auth y las tablas públicas.

## Decisiones pendientes

- Definir una política concreta para generar la contraseña temporal y un flujo seguro de reemisión/restablecimiento si la respuesta de creación se pierde.
- La marca `app_metadata.must_change_password`, la ruta `/cambiar-contrasena` y la exigencia de cambio antes de acceso quedan definidas en el contrato relacionado; su integración con Auth, layouts y RLS sigue pendiente de implementación.

## Referencias

- Contrato: [`Contrato_createUser.md`](../../Contractos/users/Contrato_createUser.md).
- HU relacionada: [`HU_cambiar_contrasena_temporal.md`](../auth/HU_cambiar_contrasena_temporal.md).
- Esquema de perfiles, roles y socios: [`01_schema.sql`](../../../supabase/migrations/20261123180319_01_schema.sql).
- Creación automática de perfiles y protección de estado: [`02_functions_triggers.sql`](../../../supabase/migrations/20261123180320_02_functions_triggers.sql).
- Permisos y acceso RLS: [`03_rls.sql`](../../../supabase/migrations/20261123180321_03_rls.sql) y [`04_seed.sql`](../../../supabase/migrations/20261123180322_04_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–10     | Pendiente de implementación y pruebas por escenario | Pendiente | — |
