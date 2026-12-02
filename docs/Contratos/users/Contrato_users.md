# Módulo users — Gestión de cuentas

## Actions

| Operación | Action | Contrato |
| --------- | ------ | -------- |
| Crear usuario y asignar rol | `createUserAction` | [`Contrato_createUser.md`](./Contrato_createUser.md) |
| Reemitir contraseña temporal | `reissueTemporaryPasswordAction` | [`Contrato_reissueTemporaryPassword.md`](./Contrato_reissueTemporaryPassword.md) |
| Listar y filtrar usuarios | `listUsersAction` | [`Contrato_listUsers.md`](./Contrato_listUsers.md) |
| Consultar detalle | `getUserAction` | [`Contrato_getUser.md`](./Contrato_getUser.md) |
| Actualizar usuario | `updateUserAction` | [`Contrato_updateUser.md`](./Contrato_updateUser.md) |
| Activar o desactivar usuario | `changeUserStatusAction` | [`Contrato_changeUserStatus.md`](./Contrato_changeUserStatus.md) |

## Historias de usuario

- HU-USUARIOS-001: [`HU_crear_usuario.md`](../../Historias_de_usuarios/usuarios/HU_crear_usuario.md).
- HU-USUARIOS-002: [`HU_listar_usuarios.md`](../../Historias_de_usuarios/usuarios/HU_listar_usuarios.md).
- HU-USUARIOS-003: [`HU_ver_usuario.md`](../../Historias_de_usuarios/usuarios/HU_ver_usuario.md).
- HU-USUARIOS-004: [`HU_editar_usuario.md`](../../Historias_de_usuarios/usuarios/HU_editar_usuario.md).
- HU-USUARIOS-005: [`HU_cambiar_estado_usuario.md`](../../Historias_de_usuarios/usuarios/HU_cambiar_estado_usuario.md).
- HU-USUARIOS-006: [`HU_reemitir_contrasena_temporal.md`](../../Historias_de_usuarios/usuarios/HU_reemitir_contrasena_temporal.md).

## Datos y autorización

Los datos de usuarios se distribuyen entre Supabase Auth y las tablas `profiles`, `roles`, `user_roles` y `members`. Las Actions vuelven a validar sesión y permisos; RLS, funciones y triggers aplican los controles de base de datos. La definición vigente se encuentra en `supabase/migrations/`.

## Errores

Los códigos y mensajes siguen el [catálogo de errores](../Contrato_errors.md).

```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
