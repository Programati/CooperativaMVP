# HU-USUARIOS-002 — Listar usuarios

> Estado: Parcialmente implementado; pendiente verificación integral con Supabase.

## Historia

Como **administrador**, quiero **consultar y filtrar el listado de usuarios por rol, datos y estado**, para **gestionar el acceso a la cooperativa y verificar la cuenta antes de cambiarlo**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta consultar usuarios, entonces recibe `UNAUTHORIZED`.
2. Dado un usuario autenticado sin el permiso `users.manage`, cuando intenta consultar usuarios, entonces recibe `FORBIDDEN`.
3. Dado un administrador autorizado, cuando consulta el listado, entonces cada fila muestra apellido y nombre, roles asignados y estado del perfil (`pending`, `active` o `inactive`); el email no ocupa una columna del listado.
4. Cuando el administrador busca por nombre, apellido o email, sin distinguir mayúsculas ni acentos, entonces el listado devuelve únicamente las cuentas que coinciden con el término ingresado.
5. Cuando el administrador filtra por rol, puede seleccionar todos, solo administradores o solo socios.
6. Cuando el administrador filtra por estado, puede seleccionar activos, dados de baja, pendientes o todos.
7. Cuando selecciona filtros de rol y estado, entonces el listado muestra las cuentas que cumplen ambos filtros; una cuenta con varios roles aparece una sola vez y puede coincidir con más de un filtro de rol.
8. Dado un administrador que consulta el listado por primera vez, entonces se muestran todos los roles y todos los estados por defecto, de modo que las cuentas nuevas `pending` sean visibles.
9. El listado se ordena ascendentemente por apellido y luego por nombre.
10. Desde una fila se puede abrir el detalle de la cuenta y navegar a su página de edición.
11. En las cuentas activas e inactivas, el botón de cambio de estado abre un modal de confirmación con nombre, email, roles, estado actual y el cambio solicitado. No se modifica la cuenta hasta confirmar.
12. Al confirmar, la operación usa [`HU-USUARIOS-005`](./HU_cambiar_estado_usuario.md); sus protecciones de permisos, auto-desactivación y último administrador siguen vigentes. Las cuentas pendientes no tienen acción de alta/baja.
13. Una operación de cambio de estado exitosa muestra una confirmación breve; si falla, el error queda visible en el modal y no se presenta un éxito.
14. Cuando se consulta o filtra el listado, entonces no se exponen contraseñas, credenciales temporales, hashes, documentos ni otros secretos de Supabase Auth.

## Fuera de alcance

- Consultar o descargar facturas.
- Crear, editar o eliminar usuarios.
- Mostrar el número de documento del socio en el listado.
- Editar los datos del usuario; se gestiona en [`HU_editar_usuario.md`](./HU_editar_usuario.md).

## Alcance actual y pendientes

- **Permiso actual:** `users.manage`, disponible para el rol `admin` según el seed actual.
- **Permiso previsto:** igual al actual.
- **Implementado:** página protegida, lectura mediante sesión/RLS, búsqueda y filtros de rol/estado, tabla de datos explícitos, confirmación de estado y navegación al detalle/edición.
- **Pendiente:** aplicar la nueva migración en el entorno de Supabase y verificar criterios con usuarios de prueba.

## Decisiones de interfaz

- El filtro de estado inicial es `all`; así quedan visibles las cuentas `pending` creadas hasta que el usuario cambie su contraseña.
- El detalle y la edición se abren desde acciones de cada fila.
- El modal de confirmación muestra solo los datos necesarios para reconocer la cuenta: nombre completo, email, roles y estado. No muestra documento ni otros datos de socio.
- El cambio de estado se implementa en la operación separada `changeUserStatus`, no dentro del servicio de listado.

## Referencias

- Contrato: [`Contrato_listUsers.md`](../../Contratos/users/Contrato_listUsers.md).
- Módulo: [`Contrato_users.md`](../../Contratos/users/Contrato_users.md).
- Modelo de perfiles y asignaciones de roles: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Políticas de lectura: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Roles disponibles: [`seed`](../../../supabase/migrations/20261126031441_seed.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–14     | Implementación existente; falta verificar los criterios con usuarios de prueba | Parcial | — |
