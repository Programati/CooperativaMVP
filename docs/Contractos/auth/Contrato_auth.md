# Módulo auth — Inicio y cierre de sesión

Este resumen cubre únicamente las operaciones para iniciar y cerrar la sesión local del usuario.
No define la consulta del usuario actual ni la protección de rutas.

## Contratos

| Operación | Contrato | Action | Alcance |
| --------- | -------- | ------ | ------- |
| Iniciar sesión | [`Contrato_signIn.md`](./Contrato_signIn.md) | `signInAction` | Autentica credenciales, valida perfil y rol activo, y devuelve el destino según rol. |
| Cerrar sesión | [`Contrato_signOut.md`](./Contrato_signOut.md) | `signOutAction` | Cierra la sesión local actual y navega al login. |

## Historias de usuario

- [`HU-AUTH-001 — Iniciar sesión`](../../Historias_de_usuarios/auth/HU_iniciar_sesion.md)
- [`HU-AUTH-002 — Cerrar sesión`](../../Historias_de_usuarios/auth/HU_cerrar_sesion.md)

## Alcance

- Inicio de sesión para cuentas activas con rol `admin` o `member`.
- Cierre de la sesión local del navegador actual; no se cierran las sesiones de otros dispositivos.
- No incluye registro público, recuperación de contraseña ni administración de sesiones remotas.
- `getCurrentUser` y la autorización de rutas quedan fuera de este módulo de operaciones de sesión; su servicio se documenta por separado en [`Contrato_getCurrentUser.md`](./Contrato_getCurrentUser.md).

## Implementación

- Actions: [`login.action.ts`](../../../src/actions/auth/login.action.ts) y [`logout.action.ts`](../../../src/actions/auth/logout.action.ts).
- Servicios: [`signIn.service.ts`](../../../src/core/services/auth/signIn.service.ts) y [`signOut.service.ts`](../../../src/core/services/auth/signOut.service.ts).
- El cierre usa `auth.signOut({ scope: "local" })`.
- El estado de verificación de los criterios se sigue en cada HU; aún está pendiente de completar.
