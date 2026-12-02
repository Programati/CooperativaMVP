# HU-USUARIOS-005 — Activar o desactivar usuario

> Estado: Parcialmente implementado; pendiente validación con Supabase.

## Historia

Como **administrador**, quiero **activar o desactivar una cuenta sin eliminar sus datos**, para **controlar su acceso y conservar su historial**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta cambiar el estado de un usuario, entonces recibe `UNAUTHORIZED` y no se realizan cambios.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta cambiar el estado de un usuario, entonces recibe `FORBIDDEN` y no se realizan cambios.
3. Dado un administrador autorizado, cuando desactiva una cuenta, entonces su perfil pasa a `inactive` y la persona deja de poder acceder a las áreas protegidas.
4. Cuando un administrador intenta desactivar su propia cuenta, entonces la operación se rechaza con `FORBIDDEN` y el estado no cambia.
5. Cuando un administrador intenta desactivar la última cuenta activa con el rol `admin`, entonces la operación se rechaza con `CONFLICT` y el estado no cambia.
6. Cuando se desactiva una cuenta, entonces no se eliminan el usuario de Auth, el perfil, los roles, el registro de socio ni las facturas. El estado `members.is_active` se conserva, ya que el estado de la cuenta y el de la membresía son independientes.
7. Dado un usuario inactivo con al menos un rol activo disponible, cuando un administrador lo activa, entonces su perfil pasa a `active` y recupera el acceso correspondiente a sus roles.
8. Cuando se reactiva una cuenta con los roles `admin` y `member`, entonces se conserva la prioridad de acceso existente a `/admin`.
9. Desde el listado, antes de confirmar el cambio, se muestra un modal con nombre completo, email, roles, estado actual y la acción solicitada. Cancelar o cerrar el modal no cambia la cuenta.
10. Después de un cambio exitoso se muestra una confirmación breve; si la operación falla, el error queda visible en el modal y el estado no se presenta como actualizado.

## Fuera de alcance

- Eliminar físicamente la cuenta o sus datos relacionados.
- Desactivar la membresía o eliminar facturas.
- Cerrar sesiones en otros navegadores o dispositivos.

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`, requerido para cambiar `profiles.status`.
- **Permiso previsto:** igual al actual.
- **Implementado:** acción, servicio, RPC transaccional, protección de auto-desactivación y serialización del último administrador; modal de confirmación desde el listado.
- **Pendiente:** aplicar la migración en Supabase y verificar criterios con usuarios de prueba.

## Decisiones pendientes

- Ninguna para esta operación.

## Referencias

- Contrato: [`Contrato_changeUserStatus.md`](../../Contratos/users/Contrato_changeUserStatus.md).
- Módulo: [`Contrato_users.md`](../../Contratos/users/Contrato_users.md).
- Estado del perfil y relación con socios: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Protección actual del estado: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql) y [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Políticas de estado y permisos: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- HU relacionada: [`HU_editar_usuario.md`](./HU_editar_usuario.md).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–10     | Action, servicio y flujo de confirmación implementados; pendiente validar la migración y los escenarios con Supabase | Parcial | — |
