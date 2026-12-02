# HU-USUARIOS-003 — Ver detalle de usuario

> Estado: Parcialmente implementado; pendiente verificación integral con Supabase.

## Historia

Como **administrador**, quiero **consultar el detalle de una cuenta**, para **revisar su información, roles y datos de socio antes de gestionarla**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta consultar el detalle de un usuario, entonces recibe `UNAUTHORIZED`.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta consultar el detalle de un usuario, entonces recibe `FORBIDDEN`.
3. Dado un administrador autorizado y un usuario existente, cuando consulta su detalle, entonces ve nombre, apellido, email, teléfono, estado del perfil y todos sus roles asignados.
4. Dado un usuario con un registro asociado en `members`, cuando el administrador consulta su detalle, entonces ve `member_number` y `document_number`; esos datos solo se incluyen si quien consulta tiene `members.manage`.
5. Dado un identificador de usuario inexistente, cuando se consulta su detalle, entonces recibe `NOT_FOUND`.
6. Cuando se muestra el detalle, entonces no se exponen contraseñas, credenciales temporales, hashes ni otros secretos de Supabase Auth.

## Fuera de alcance

- Consultar o gestionar facturas del usuario.
- Modificar datos, roles o estado de la cuenta; esas operaciones tienen historias separadas.
- Consultar sesiones de Auth o credenciales.

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`; la consulta de datos de socio también requiere `members.manage`.
- **Permiso previsto:** igual al actual.
- **Implementado:** página `/admin/users/[id]`, consulta mediante Action y RLS, detalle de perfil/roles y datos de socio cuando el actor tiene `members.manage`; la vista incluye controles para acciones de gestión documentadas por separado.
- **Pendiente:** verificar permisos y respuestas de error con Supabase.

## Decisiones pendientes

- Ninguna para esta operación.

## Referencias

- Contrato: [`Contrato_getUser.md`](../../Contratos/users/Contrato_getUser.md).
- Módulo: [`Contrato_users.md`](../../Contratos/users/Contrato_users.md).
- Modelo de perfiles, roles y socios: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Políticas de lectura: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–6      | Vista y Action implementadas; pendiente verificar respuestas por escenario con Supabase | Parcial | — |
