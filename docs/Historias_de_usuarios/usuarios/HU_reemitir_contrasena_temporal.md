# HU-USUARIOS-006 — Reemitir contraseña temporal

> Estado: Implementada en el código; pendiente verificación de extremo a extremo con Supabase.

## Historia

Como **administrador autorizado**, quiero **emitir una nueva contraseña temporal para una cuenta que aún debe cambiarla**, para **restablecer su acceso inicial sin conocer ni recuperar su contraseña anterior**.

## Criterios de aceptación

1. Sin sesión, la solicitud se rechaza con `UNAUTHORIZED`; sin `users.manage` se rechaza con `FORBIDDEN`.
2. El administrador puede reemitir desde el detalle de un usuario solo si el objetivo es otra cuenta `active` o `pending` que conserve `must_change_password = true`.
3. Se exige permiso `roles.manage` para un objetivo con rol `admin` y `members.manage` para un objetivo con rol `member`; una cuenta con ambos roles requiere ambos permisos.
4. No se permite reemitir la propia contraseña, para perfiles inactivos, para una cuenta que ya completó el cambio, sin rol activo permitido ni con membresía inactiva cuando corresponde.
5. Al éxito se genera una clave nueva, se guarda en Supabase Auth, se vuelve a activar la obligación de cambio y se muestra una sola vez al administrador. No se devuelve la clave previa ni se guarda en logs o almacenamiento persistente.
6. La cuenta objetivo sigue sin acceso a datos de negocio hasta que cambie la contraseña temporal; al cambiarla puede entrar según sus roles.
7. Ante error, la interfaz muestra el fallo y no muestra éxito; la clave anterior no se presenta ni se recupera.

## Fuera de alcance

- Crear la cuenta inicial (HU-USUARIOS-001).
- Cambiar la contraseña del propio usuario o recuperar contraseñas olvidadas.

## Referencias

- Contrato: [`Contrato_reissueTemporaryPassword.md`](../../Contratos/users/Contrato_reissueTemporaryPassword.md).
- Detalle: [`user-detail-panel.tsx`](../../../src/features/admin/components/user-detail-panel.tsx).
- HU relacionada: [`HU_cambiar_contrasena_temporal.md`](../auth/HU_cambiar_contrasena_temporal.md).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–7 | Código implementado; pendiente verificación con Supabase | Parcial | — |
