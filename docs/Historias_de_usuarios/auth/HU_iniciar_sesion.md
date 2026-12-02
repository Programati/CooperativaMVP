# HU-AUTH-001 — Iniciar sesión

> Estado: Parcial (la implementación existe; falta registrar la verificación de todos los criterios).

## Historia

Como **socio o administrador con una cuenta habilitada**, quiero **iniciar sesión con mi correo y contraseña**, para **acceder al área correspondiente a mi rol**.

## Criterios de aceptación

1. Dada una cuenta con `profiles.status = 'active'`, un rol `admin` activo y sin cambio obligatorio de contraseña pendiente, cuando sus credenciales son válidas, entonces se crea una sesión local y se la dirige a `/admin`.
2. Dada una cuenta con `profiles.status = 'active'`, un rol `member` activo y sin cambio obligatorio de contraseña pendiente, cuando sus credenciales son válidas, entonces se crea una sesión local y se la dirige a `/portal`.
3. Dada una cuenta con ambos roles activos, cuando inicia sesión, entonces se la dirige a `/admin`, porque `admin` tiene prioridad.
4. Dada una persona que envía un correo inválido o deja vacío el correo o la contraseña, cuando intenta iniciar sesión, entonces recibe `VALIDATION_ERROR` y no se intenta autenticar con Supabase.
5. Dadas credenciales incorrectas o una cuenta bloqueada, cuando se intenta iniciar sesión, entonces recibe `UNAUTHORIZED` con un mensaje genérico que no revela si el correo existe ni si la cuenta está bloqueada.
6. Dadas credenciales válidas de una cuenta cuyo perfil no está activo ni tiene un cambio obligatorio pendiente, o que no tiene un rol activo `admin` o `member`, cuando intenta iniciar sesión, entonces recibe `FORBIDDEN` y la sesión creada durante el intento se cierra localmente.
7. Dada una cuenta creada en Supabase Auth, mientras su perfil permanezca en estado `pending` sin cambio obligatorio de contraseña o no tenga un rol activo asignado, entonces no puede completar el inicio de sesión. Una cuenta `pending` con cambio obligatorio puede iniciar una sesión limitada únicamente para cambiar la contraseña.
8. Dada una falla inesperada de Supabase o al consultar el perfil o los roles, cuando se intenta iniciar sesión, entonces recibe `INTERNAL_ERROR`; si la autenticación ya había creado una sesión, esta se cierra localmente.
9. Dada una cuenta `active` o `pending` con al menos un rol activo y `app_metadata.must_change_password = true`, cuando inicia sesión con credenciales válidas, entonces se crea una sesión y se la dirige a `/cambiar-contrasena`, sin acceso a las áreas protegidas ni a sus datos de negocio hasta completar el cambio. Si estaba `pending`, pasa a `active` solo tras cambiar la contraseña.

## Fuera de alcance

- Crear una cuenta o registrar usuarios públicamente.
- Obtener el usuario actual y proteger/redirigir rutas según la sesión; ese caso se documentará por separado.
- Recuperar una contraseña olvidada o cambiar voluntariamente una contraseña no temporal.
- El cambio obligatorio de la contraseña temporal, que se define en [`HU_cambiar_contrasena_temporal.md`](./HU_cambiar_contrasena_temporal.md).

## Alcance actual y pendientes

- **Permiso actual:** público para enviar credenciales; perfiles activos con rol activo pueden acceder, y perfiles pendientes con cambio obligatorio solo pueden completar ese cambio.
- **Permiso previsto:** igual al actual; las cuentas las provisiona el administrador.
- **Implementado:** `signInAction` valida el input, autentica con Supabase, comprueba el estado del perfil y los roles activos, devuelve `redirectTo` y cierra la sesión local si falla una comprobación posterior a la autenticación. La cuenta nueva permanece `pending` hasta cambiar la contraseña.
- **Pendiente:** registrar pruebas para cada criterio, incluyendo cuenta pendiente/inactiva, sin rol, con ambos roles y con cambio obligatorio pendiente. Verificar la redirección y el bloqueo mientras el cambio temporal está pendiente.

## Decisiones pendientes

- Ninguna para esta operación. La prioridad de `admin` sobre `member` ya está definida en el código.

## Referencias

- Contrato: [`Contrato_signIn.md`](../../Contratos/auth/Contrato_signIn.md).
- Módulo auth: [`Contrato_auth.md`](../../Contratos/auth/Contrato_auth.md).
- Action: [`login.action.ts`](../../../src/actions/auth/login.action.ts).
- Schema y tipo de input: [`auth.schema.ts`](../../../src/core/schemas/auth/auth.schema.ts) (`signInSchema`, `SignInInput`).
- Servicio: [`signIn.service.ts`](../../../src/core/services/auth/signIn.service.ts).
- Tipos de salida y errores: [`signIn.types.ts`](../../../src/core/types/auth/signIn.types.ts) (`RoleCode`, `SignInData`, `ROLE_HOME`) y [`action-result.ts`](../../../src/core/types/action-result.ts) (`ActionResult`, `ErrorCode`, `FieldErrors`).
- Front: [`login-form.tsx`](../../../src/features/auth/components/login-form.tsx).
- Esquema y estado del perfil: [`extensions_and_types`](../../../supabase/migrations/20261126031428_extensions_and_types.sql) y [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql) (`profile_status`: `pending`, `active`, `inactive`; `user_roles`; `roles`).
- Funciones, triggers y políticas RLS: [`functions_and_procedures`](../../../supabase/migrations/20261126031434_functions_and_procedures.sql), [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql) y [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Roles disponibles: [`seed`](../../../supabase/migrations/20261126031441_seed.sql) (`admin`, `member`).

### Consideraciones de base de datos

- `on_auth_user_created` ejecuta `handle_new_user()` al crear una fila en `auth.users`; crea el perfil con el estado predeterminado `pending`. Este trigger pertenece al alta de la cuenta, no se ejecuta al iniciar sesión.
- Las políticas RLS permiten leer los roles propios durante el cambio obligatorio, incluso con perfil `pending`; el resto de datos protegidos sigue requiriendo un perfil activo sin cambio pendiente.
- `has_permission()` no determina el destino del login. El destino se resuelve por `roles.code` e `is_active`; `admin` tiene prioridad sobre `member`.
- El login no modifica las tablas públicas ni ejecuta sus triggers de actualización. La sesión se administra con Supabase Auth y cookies de `@supabase/ssr`.

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–9      | Pendiente de registrar pruebas por escenario | Pendiente | — |
