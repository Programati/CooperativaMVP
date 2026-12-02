# Módulo auth — Sesión y credenciales iniciales

Este resumen cubre el inicio y cierre de sesión local y el cambio obligatorio de la contraseña
temporal que se entrega al crear una cuenta. No define `getCurrentUser` como operación de sesión:
su servicio se documenta por separado, aunque participa en la protección del flujo de cambio.

## Contratos

| Operación | Contrato | Action | Alcance |
| --------- | -------- | ------ | ------- |
| Iniciar sesión | [`Contrato_signIn.md`](./Contrato_signIn.md) | `signInAction` | Autentica credenciales y valida perfil/rol; si hay cambio obligatorio devuelve `/cambiar-contrasena`, si no, el destino por rol. |
| Cerrar sesión | [`Contrato_signOut.md`](./Contrato_signOut.md) | `signOutAction` | Cierra la sesión local actual y navega al login. |
| Cambiar contraseña temporal | [`Contrato_changeTemporaryPassword.md`](../users/Contrato_changeTemporaryPassword.md) | `changeTemporaryPasswordAction` | Permite definir una contraseña propia antes de acceder al área protegida. |

## Historias de usuario

- [`HU-AUTH-001 — Iniciar sesión`](../../Historias_de_usuarios/auth/HU_iniciar_sesion.md)
- [`HU-AUTH-002 — Cerrar sesión`](../../Historias_de_usuarios/auth/HU_cerrar_sesion.md)
- [`HU-AUTH-003 — Cambiar contraseña temporal`](../../Historias_de_usuarios/auth/HU_cambiar_contrasena_temporal.md)

## Catálogo de errores

Las operaciones usan los códigos y reglas de [`Contrato_errors.md`](../Contrato_errors.md).

## Alcance

- Inicio de sesión para cuentas activas con rol `admin` o `member`.
- Cierre de la sesión local del navegador actual; no se cierran las sesiones de otros dispositivos.
- El cambio obligatorio de la contraseña temporal de una cuenta creada por un administrador, antes del primer acceso a `/admin` o `/portal`.
- No incluye registro público, recuperación de contraseña ni administración de sesiones remotas.
- `getCurrentUser` sigue documentado por separado en [`Contrato_getCurrentUser.md`](./Contrato_getCurrentUser.md); sus layouts deben aplicar el bloqueo de acceso mientras `must_change_password` esté activo.

## Implementación

- Actions: [`login.action.ts`](../../../src/actions/auth/login.action.ts) y [`logout.action.ts`](../../../src/actions/auth/logout.action.ts).
- Servicios: [`signIn.service.ts`](../../../src/core/services/auth/signIn.service.ts) y [`signOut.service.ts`](../../../src/core/services/auth/signOut.service.ts).
- El cierre usa `auth.signOut({ scope: "local" })`.
- El estado de verificación de los criterios se sigue en cada HU; aún está pendiente de completar.
- El cambio obligatorio está implementado en `changeTemporaryPasswordAction`, `getCurrentUser` y la protección de rutas; las HUs enlazadas mantienen el estado de verificación de extremo a extremo.
