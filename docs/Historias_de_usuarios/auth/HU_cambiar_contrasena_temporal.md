# HU-AUTH-003 — Cambiar contraseña temporal en el primer acceso

> Estado: Parcialmente implementado

## Historia

Como **usuario que recibió una contraseña temporal**, quiero **definir mi propia contraseña antes de entrar al portal**, para **proteger mi cuenta y evitar seguir usando una credencial inicial**.

## Criterios de aceptación

1. Dado un usuario que inicia sesión con una contraseña temporal, cuando la autenticación es válida, entonces no puede acceder a `/admin`, `/portal` ni a sus datos protegidos hasta completar el cambio.
2. Cuando el usuario debe cambiar su contraseña temporal, entonces la aplicación lo dirige a `/cambiar-contrasena` y no le permite omitirlo navegando directamente a otra ruta protegida.
3. Dado un usuario sin sesión, cuando intenta completar el cambio, entonces recibe `UNAUTHORIZED`.
4. Dado un usuario autenticado con cambio obligatorio pendiente, cuando envía una nueva contraseña válida y su confirmación coincide, entonces la contraseña de Supabase Auth se actualiza, se elimina la obligación de cambio y, si el perfil estaba `pending`, pasa a `active`.
5. Cuando el cambio termina correctamente, entonces el usuario accede al destino correspondiente a sus roles activos; si tiene `admin` y `member`, el destino es `/admin`.
6. Dada una contraseña no válida o una confirmación diferente, cuando intenta cambiarla, entonces recibe `VALIDATION_ERROR`, la contraseña actual no cambia y la obligación permanece activa.
7. Dada una falla de Supabase Auth, cuando intenta cambiarla, entonces recibe un error explícito y no se permite el acceso al portal como si el cambio hubiera terminado correctamente.
8. Cuando el cambio se completa, entonces la contraseña temporal deja de ser válida y no puede volver a consultarse desde la aplicación.

## Fuera de alcance

- Recuperar una contraseña olvidada.
- Cambiar la contraseña de una cuenta que no está en el estado de cambio obligatorio.
- Cerrar sesiones en otros navegadores o dispositivos.
- Administrar o restablecer la contraseña de otra persona.

## Alcance actual y pendientes

- **Permiso actual:** usuario autenticado con perfil `pending` o `active` y cambio obligatorio pendiente; solo puede actualizar su propia contraseña.
- **Permiso previsto:** igual al actual.
- **Implementado:** Action, schema y service para cambiar la clave; formulario y ruta `/cambiar-contrasena`; login y layouts bloquean el acceso a `/admin` y `/portal` hasta completar el cambio; RLS mantiene protegidos los datos de negocio.
- **Pendiente:** validar el flujo completo contra Supabase. La reemisión de claves temporales se gestiona por separado en [`HU_reemitir_contrasena_temporal.md`](../usuarios/HU_reemitir_contrasena_temporal.md).

## Decisiones pendientes


## Referencias

- Contrato: [`Contrato_changeTemporaryPassword.md`](../../Contratos/users/Contrato_changeTemporaryPassword.md).
- Módulo auth: [`Contrato_auth.md`](../../Contratos/auth/Contrato_auth.md).
- HU relacionada: [`HU_crear_usuario.md`](../usuarios/HU_crear_usuario.md).
- HU de inicio de sesión: [`HU_iniciar_sesion.md`](./HU_iniciar_sesion.md).
- Tipos de resultado y errores: [`action-result.ts`](../../../src/core/types/action-result.ts).
- Servicio de autenticación existente: [`signIn.service.ts`](../../../src/core/services/auth/signIn.service.ts).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–8      | `pnpm build` y `pnpm lint`; falta prueba de extremo a extremo con Supabase | Parcial | 2026-11-27 |
