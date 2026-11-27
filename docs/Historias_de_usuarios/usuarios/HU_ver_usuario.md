# HU-USUARIOS-003 — Ver detalle de usuario

> Estado: Borrador

## Historia

Como **administrador**, quiero **consultar el detalle de una cuenta**, para **revisar su información, roles y datos de socio antes de gestionarla**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta consultar el detalle de un usuario, entonces recibe `UNAUTHORIZED`.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta consultar el detalle de un usuario, entonces recibe `FORBIDDEN`.
3. Dado un administrador autorizado y un usuario existente, cuando consulta su detalle, entonces ve nombre, apellido, email, teléfono, estado del perfil y todos sus roles asignados.
4. Dado un usuario con un registro asociado en `members`, cuando el administrador consulta su detalle, entonces ve `member_number`, `document_number` y el estado del registro de socio.
5. Dado un identificador de usuario inexistente, cuando se consulta su detalle, entonces recibe `NOT_FOUND`.
6. Cuando se muestra el detalle, entonces no se exponen contraseñas, credenciales temporales, hashes ni otros secretos de Supabase Auth.

## Fuera de alcance

- Consultar o gestionar facturas del usuario.
- Modificar datos, roles o estado de la cuenta.
- Consultar sesiones de Auth o credenciales.

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`; la consulta de datos de socio también requiere `members.manage`.
- **Permiso previsto:** igual al actual.
- **Implementado:** las tablas y políticas RLS permiten las lecturas autorizadas; la vista y su acceso desde el panel todavía están pendientes.
- **Pendiente:** implementar la consulta de detalle y manejar el caso de usuario inexistente.

## Decisiones pendientes

- Ninguna para esta operación.

## Referencias

- Contrato: [`Contrato_getUser.md`](../../Contractos/users/Contrato_getUser.md).
- Modelo de perfiles, roles y socios: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Políticas de lectura: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–6      | Pendiente de implementación y pruebas por escenario | Pendiente | — |
