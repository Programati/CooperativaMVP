# HU-USUARIOS-004 — Editar datos de usuario

> Estado: Parcialmente implementado; edición de roles y membresías nuevas fuera de la operación actual.

## Historia

Como **administrador**, quiero **editar el email, los datos de perfil y los datos de una membresía existente**, para **mantener actualizada la información y sus permisos de acceso**.

## Criterios de aceptación

1. Sin sesión, la solicitud se rechaza con `UNAUTHORIZED`; sin `users.manage`, se rechaza con `FORBIDDEN`.
2. El administrador puede actualizar email, nombre, apellido y teléfono de una cuenta existente; se validan email y longitudes antes de guardar.
3. Si el email ya está usado, se devuelve `CONFLICT`.
4. Si la cuenta tiene una membresía existente y el administrador posee `members.manage`, puede actualizar número de socio y documento con sus reglas de formato y unicidad.
5. No se eliminan ni se crean roles o membresías desde esta operación.
6. Si se encuentra un error, la interfaz informa que la actualización no se completó. Debido a que Auth y las tablas públicas no comparten transacción y el servicio no compensa escrituras previas, un error posterior puede dejar cambios parciales; esta limitación debe resolverse antes de exigir atomicidad.

## Fuera de alcance

- Modificar asignaciones de roles; no se aceptan en el schema actual.
- Restablecer contraseñas de cuentas existentes.
- Eliminar físicamente cuentas o registros de socio.
- Cambiar el estado de activación de la cuenta; se gestiona en [`HU_cambiar_estado_usuario.md`](./HU_cambiar_estado_usuario.md).

## Alcance actual y pendientes

- **Permiso actual:** `users.manage` para perfiles y roles; `members.manage` para datos del socio. El rol `admin` tiene ambos permisos según el seed actual.
- **Permiso previsto:** igual al actual.
- **Implementado:** `updateUserAction`, servicio y formulario de detalle para editar email, nombre, apellido, teléfono y datos del socio existente; la actualización de Auth y las tablas tiene compensaciones ante fallos.
- **Pendiente:** ofrecer operaciones de roles/membresías nuevas en una historia separada y resolver la consistencia ante fallos parciales; verificar con Supabase.

## Decisiones pendientes

- Definir e implementar una operación aparte para cambios de roles y altas de membresía.

## Referencias

- Contrato: [`Contrato_updateUser.md`](../../Contratos/users/Contrato_updateUser.md).
- Módulo: [`Contrato_users.md`](../../Contratos/users/Contrato_users.md).
- Modelo de datos y restricciones: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Triggers y protección del estado del perfil: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql) y [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Políticas de actualización: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Permisos asignados a `admin`: [`seed`](../../../supabase/migrations/20261126031441_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–6      | Edición parcial disponible; faltan los casos de roles y verificación de extremo a extremo | Parcial | — |
