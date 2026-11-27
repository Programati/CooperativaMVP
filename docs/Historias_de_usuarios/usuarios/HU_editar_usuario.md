# HU-USUARIOS-004 — Editar usuario

> Estado: Borrador

## Historia

Como **administrador**, quiero **editar los datos, el email, los roles y los datos de socio de una cuenta**, para **mantener actualizada la información y sus permisos de acceso**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta editar un usuario, entonces recibe `UNAUTHORIZED` y no se realizan cambios.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta editar un usuario, entonces recibe `FORBIDDEN` y no se realizan cambios.
3. Dado un administrador autorizado, cuando edita nombre, apellido o teléfono, entonces se validan sus longitudes y formatos conforme al modelo y se guardan los cambios.
4. Cuando el administrador cambia el email, entonces el email se actualiza directamente en la cuenta de Auth, sin requerir confirmación de la persona usuaria. Un email ya utilizado produce `CONFLICT` y conserva los datos anteriores.
5. Cuando el administrador modifica los roles, entonces se guardan las asignaciones seleccionadas en conjunto. Una cuenta activa debe conservar al menos un rol activo disponible (`admin` o `member`).
6. Cuando se asigna el rol `member` a una cuenta sin registro asociado, entonces el administrador debe proporcionar `member_number` y `document_number` válidos y únicos, y la operación crea el registro vinculado.
7. Cuando la cuenta ya tiene registro de socio y el administrador edita sus datos, entonces se actualizan `member_number` y `document_number` respetando sus restricciones de longitud y unicidad.
8. Cuando se quita el rol `member`, entonces no se elimina físicamente el registro de socio ni sus facturas asociadas.
9. Cuando una modificación de roles dejaría a la cooperativa sin administradores activos, entonces se rechaza con `CONFLICT` y se conservan las asignaciones anteriores.
10. Dada una falla durante el guardado de datos de perfil, Auth, roles o socio, cuando termina la operación, entonces no se informa éxito ni se presenta un estado parcial como si el conjunto de cambios hubiera concluido correctamente.

## Fuera de alcance

- Crear o editar la definición de roles y permisos.
- Restablecer contraseñas de cuentas existentes.
- Eliminar físicamente cuentas o registros de socio.
- Cambiar el estado de activación de la cuenta; se gestiona en [`HU_cambiar_estado_usuario.md`](./HU_cambiar_estado_usuario.md).

## Alcance actual y pendientes

- **Permiso actual:** `users.manage` para perfiles y roles; `members.manage` para datos del socio. El rol `admin` tiene ambos permisos según el seed actual.
- **Permiso previsto:** igual al actual.
- **Implementado:** las tablas y políticas RLS admiten actualizaciones autorizadas de perfil, asignaciones de roles y datos del socio; la operación coordinada desde la aplicación está pendiente.
- **Pendiente:** implementar la sincronización del email en Auth, la edición de datos, la protección del último administrador activo y el manejo de fallas parciales.

## Decisiones pendientes

- Definir en el contrato las garantías de consistencia cuando una edición involucra Auth y varias tablas públicas.

## Referencias

- Contrato: [`Contrato_updateUser.md`](../../Contractos/users/Contrato_updateUser.md).
- Modelo de datos y restricciones: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Triggers y protección del estado del perfil: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql) y [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Políticas de actualización: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Permisos asignados a `admin`: [`seed`](../../../supabase/migrations/20261126031441_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–10     | Pendiente de implementación y pruebas por escenario | Pendiente | — |
