# signOut — Cerrar sesión

| Campo      | Valor                                                          |
| ---------- | -------------------------------------------------------------- |
| Action     | `src/actions/auth/logout.action.ts` (`signOutAction`)          |
| Schema     | No aplica (no recibe input)                                    |
| Servicio   | `src/core/services/auth/signOut.service.ts` (`signOut`)        |
| Permiso    | Cualquier usuario, con o sin acceso. No consulta perfil ni rol |
| Transporte | Server Action; no existe un Route Handler equivalente          |

## Uso desde el front

| Import            | Ruta                                | Para qué          |
| ----------------- | ----------------------------------- | ----------------- |
| `signOutAction`   | `src/actions/auth/logout.action.ts` | Cierra la sesión  |
| `ActionResult<T>` | `src/core/types/action-result.ts`   | Tipa la respuesta |

```tsx
const result = await signOutAction();

if (!result.ok) {
  // result.error.message
  return;
}

router.replace("/login");
router.refresh();
```

## Input

Ninguno. La sesión sale de las cookies (`@supabase/ssr`, cliente `server.ts`).

## Éxito

`ActionResult<null>`

```json
{ "ok": true, "data": null, "message": "Sesión cerrada" }
```

Es idempotente: sin sesión activa también devuelve éxito.

## Errores

| code             | Cuándo                            | message                              |
| ---------------- | --------------------------------- | ------------------------------------ |
| `INTERNAL_ERROR` | Falla inesperada de Supabase Auth | Error inesperado. Inténtalo de nuevo |

No hay `VALIDATION_ERROR`, `UNAUTHORIZED` ni `FORBIDDEN`: debe poder cerrar sesión incluso una cuenta sin acceso (ej. `pendiente@cooperativa.test`).
El mensaje `INTERNAL_ERROR` se toma de `src/core/errors/action-error-messages.ts`. La Action no traduce el error a HTTP.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Validación por capa

- **Zod:** no aplica.
- **Servicio:** `auth.signOut({ scope: "local" })`. Solo cierra la sesión de este navegador, no las demás del usuario.
- **Errores parciales:** Supabase puede eliminar la sesión local antes de que falle una revocación remota inesperada. En ese caso la Action devuelve `INTERNAL_ERROR`, aunque la sesión local ya pudo haberse eliminado; no hay rollback.
- **Base de datos (RLS):** no interviene.

## Efectos secundarios

- Supabase Auth elimina las cookies de sesión mediante `@supabase/ssr`.
- Si la Action tiene éxito, el cliente reemplaza la ruta por `/login` y ejecuta `router.refresh()`.
- Si la Action devuelve `INTERNAL_ERROR`, el botón muestra el error y permanece en la ruta actual; la sesión local podría ya estar eliminada por el comportamiento de `scope: "local"`.
- No usa `createAdminClient()`.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Service
  participant Supabase
  Front->>Action: signOutAction()
  Action->>Service: signOut()
  Service->>Supabase: cerrar sesión local
  alt falla signOut
    Supabase-->>Service: error
    Service-->>Action: INTERNAL_ERROR
    Action-->>Front: ActionResult de error
    Front->>Front: mostrar error
    Front->>Front: permanecer en la ruta actual
  else cierre local correcto
    Supabase-->>Service: ok
    Service-->>Action: ok
    Action-->>Front: ActionResult de éxito
    Front->>Front: reemplazar ruta por /login y actualizar
  end
```

## Estado de implementación

- **Implementado:** servicio, Action y botón usados en los layouts.
- **Pendiente:** registrar pruebas de idempotencia, cierre local y fallo de revocación remota.
