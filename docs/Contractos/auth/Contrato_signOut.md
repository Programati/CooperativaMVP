# signOut — Cerrar sesión

| Campo           | Valor                                                          |
| --------------- | -------------------------------------------------------------- |
| Action          | `src/actions/auth/logout.action.ts` (`signOutAction`)          |
| Schema          | No aplica (no recibe input)                                    |
| Servicio        | `src/core/services/auth/signOut.service.ts` (`signOut`)        |
| Permiso         | Cualquier usuario, con o sin acceso. No consulta perfil ni rol |
| Equivalente API | `POST /api/auth/logout → 200 / 500`                            |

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

router.push("/login");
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

| code             | Cuándo                            | message                              | HTTP (API) |
| ---------------- | --------------------------------- | ------------------------------------ | ---------- |
| `INTERNAL_ERROR` | Falla inesperada de Supabase Auth | Error inesperado. Inténtalo de nuevo | 500        |

No hay `VALIDATION_ERROR`, `UNAUTHORIZED` ni `FORBIDDEN`: debe poder cerrar sesión incluso una cuenta sin acceso (ej. `pendiente@cooperativa.test`).

## Validación por capa

- **Zod:** no aplica.
- **Servicio:** `auth.signOut({ scope: "local" })`. Solo cierra la sesión de este navegador, no las demás del usuario.
- **Base de datos (RLS):** no interviene.

## Efectos secundarios

- Supabase Auth elimina las cookies de sesión mediante `@supabase/ssr`.
- El cliente navega a `/login` y ejecuta `router.refresh()`.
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
  Service->>Supabase: auth.signOut({ scope: "local" })
  Supabase-->>Service: ok | error
  Service-->>Action: ok | INTERNAL_ERROR
  Action-->>Front: ActionResult<null>
  Front->>Front: router.push("/login") + router.refresh()
```

## Estado de implementación

- **Pendiente:** servicio, action, `logout-button.tsx` y su uso en los layouts.
