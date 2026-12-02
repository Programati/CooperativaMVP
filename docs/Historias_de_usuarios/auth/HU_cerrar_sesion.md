# HU-AUTH-002 — Cerrar sesión

> Estado: Parcial (la implementación existe; falta registrar la verificación de los criterios).

## Historia

Como **usuario con una sesión abierta**, quiero **cerrarla desde la aplicación**, para **evitar que otra persona use mi sesión en este navegador o dispositivo**.

## Criterios de aceptación

1. Dado un usuario con una sesión local activa, cuando elige “Cerrar sesión” y la operación termina correctamente, entonces se cierra solo la sesión de este navegador y la aplicación navega a `/login`.
2. Dado un usuario con sesión activa en otro navegador o dispositivo, cuando cierra la sesión local actual, entonces esa otra sesión no se cierra.
3. Dada una llamada a cerrar sesión sin una sesión activa, cuando la operación termina correctamente, entonces devuelve éxito de forma idempotente.
4. Dada una falla de Supabase Auth al cerrar sesión, cuando la operación falla, entonces recibe `INTERNAL_ERROR`, la interfaz informa el error y no presenta la operación como exitosa ni navega como si se hubiera cerrado la sesión.
5. Dado un usuario autenticado cuya cuenta no tiene acceso al portal, cuando solicita cerrar sesión, entonces la operación sigue estando disponible y no exige un perfil activo ni un rol.

## Fuera de alcance

- Cerrar todas las sesiones del usuario en otros navegadores o dispositivos.
- Desactivar o eliminar la cuenta.
- Obtener el usuario actual y proteger/redirigir rutas según la sesión; ese caso se documentará por separado.

## Alcance actual y pendientes

- **Permiso actual:** no requiere rol ni perfil activo; puede invocarse con o sin sesión.
- **Permiso previsto:** igual al actual, para que una cuenta sin acceso también pueda cerrar su sesión local.
- **Implementado:** `signOutAction` llama al servicio, que usa `auth.signOut({ scope: "local" })`; la interfaz muestra error si falla y, si tiene éxito, reemplaza la ruta por `/login`.
- **Pendiente:** registrar pruebas de cierre local, idempotencia sin sesión y error de Supabase.

## Decisiones pendientes

- Ninguna para esta operación. El alcance se limita a la sesión local, no a todas las sesiones del usuario.

## Referencias

- Contrato: [`Contrato_signOut.md`](../../Contratos/auth/Contrato_signOut.md).
- Módulo auth: [`Contrato_auth.md`](../../Contratos/auth/Contrato_auth.md).
- Action: [`logout.action.ts`](../../../src/actions/auth/logout.action.ts).
- Servicio: [`signOut.service.ts`](../../../src/core/services/auth/signOut.service.ts) (`SignOutResult`).
- Tipo de respuesta y errores: [`action-result.ts`](../../../src/core/types/action-result.ts) (`ActionResult<null>`, `ErrorCode`).
- Front: [`logout-button.tsx`](../../../src/features/auth/components/logout-button.tsx).
- Cliente de servidor y cookies: [`server.ts`](../../../src/lib/supabase/server.ts).
- Funciones/triggers de base de datos revisados: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql) y [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

### Consideraciones de base de datos

- El esquema no tiene una tabla de sesiones propia: el cierre se realiza en Supabase Auth y elimina la sesión local/cookies administradas por `@supabase/ssr`.
- No se consultan tablas con RLS ni se modifica `profiles`, `user_roles` o `roles`; por tanto, los triggers de perfiles, roles y `updated_at` no se ejecutan al cerrar sesión.
- La operación no requiere `is_active_user()` ni `has_permission()`.

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–5      | Pendiente de registrar pruebas por escenario | Pendiente | — |
