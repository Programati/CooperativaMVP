# HU-USUARIOS-002 — Listar usuarios

> Estado: Borrador

## Historia

Como **administrador**, quiero **consultar el listado de usuarios y localizar cuentas por sus datos o estado**, para **gestionar el acceso a la cooperativa**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta consultar usuarios, entonces recibe `UNAUTHORIZED`.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta consultar usuarios, entonces recibe `FORBIDDEN`.
3. Dado un administrador autorizado, cuando consulta el listado, entonces cada fila muestra nombre, apellido, email, roles asignados y estado del perfil (`pending`, `active` o `inactive`).
4. Cuando el administrador busca por nombre, apellido o email, entonces el listado devuelve únicamente las cuentas que coinciden con el término ingresado.
5. Cuando el administrador filtra por rol o estado, entonces el listado muestra únicamente las cuentas que cumplen los filtros seleccionados; se permite combinar filtros.
6. Cuando una cuenta tiene varios roles, entonces se muestran todos los roles asignados, sin duplicar la cuenta en el listado.
7. Cuando se consulta o filtra el listado, entonces no se exponen contraseñas, credenciales temporales, hashes ni otros secretos de Supabase Auth.

## Fuera de alcance

- Consultar o descargar facturas.
- Crear, editar, activar, desactivar o eliminar usuarios.
- Mostrar el número de documento del socio en el listado.

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`, disponible para el rol `admin` según el seed actual.
- **Permiso previsto:** igual al actual.
- **Implementado:** las políticas RLS permiten que un usuario con `users.manage` consulte perfiles y roles asignados; el listado de la aplicación todavía está pendiente.
- **Pendiente:** implementar búsqueda, filtros y presentación del listado sin exponer datos de autenticación.

## Decisiones pendientes

- Ninguna para esta operación.

## Referencias

- Contrato: [`Contrato_listUsers.md`](../../Contractos/users/Contrato_listUsers.md).
- Modelo de perfiles y asignaciones de roles: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Políticas de lectura: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Roles disponibles: [`seed`](../../../supabase/migrations/20261126031441_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–7      | Pendiente de implementación y pruebas por escenario | Pendiente | — |
