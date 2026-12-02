# getMemberProfile — Consultar mi perfil de socio

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-PORTAL-001`](../../Historias_de_usuarios/portal/HU_consultar_perfil.md) |
| Módulo | [`Contrato_member.md`](./Contrato_member.md) |
| Página/UI | `/portal/profile`; `src/features/member/components/member-profile.tsx` |
| Action | `src/actions/member/getMemberProfile.action.ts` (`getMemberProfileAction`) |
| Servicio | `src/core/services/member/getMemberProfile.service.ts` |
| Permiso | Sesión válida, rol `member`, sin cambio obligatorio; RLS de propiedad |
| Transporte | Server Action; sin Route Handler |

## Uso desde el front

`useMemberProfile` en `src/features/member/queries.ts` consume esta Action; `MemberProfile` muestra el resultado en `/portal/profile`.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `getMemberProfileAction` | `src/actions/member/getMemberProfile.action.ts` | Consulta el perfil propio |

## Input

No recibe input. Identifica el perfil desde `getCurrentUser()`.

## Éxito

Devuelve `ActionResult<MemberProfileData>` con `name`, `lastName`, `email`, `phone` y `member` (`memberNumber`, `documentNumber`, `isActive`) o `null` si no hay registro visible.

```json
{ "ok": true, "data": { "name": "Ana", "lastName": "Pérez", "email": "ana@example.test", "phone": null, "member": { "memberNumber": "S-0001", "documentNumber": "30111222", "isActive": true } }, "message": "Perfil consultado" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `UNAUTHORIZED` | No hay sesión válida | No aplica |
| `FORBIDDEN` | Rol distinto de `member` o cambio obligatorio pendiente | No aplica |
| `INTERNAL_ERROR` | Fallo en Auth, perfil o consulta de membresía | No aplica |

```json
{ "ok": false, "error": { "code": "FORBIDDEN", "message": "No tienes permiso para realizar esta acción" } }
```

## Autorización y efectos

La Action valida al usuario con `getCurrentUser`, exige rol `member` y ausencia de cambio de contraseña pendiente. El servicio lee `profiles.phone` y la membresía del propio usuario con el cliente de sesión y RLS. Solo lectura. La página presenta los datos como solo lectura; los cambios los realiza administración.

## Efectos secundarios

Solo lectura; no modifica datos ni Storage.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as getMemberProfileAction
  participant Current as getCurrentUser
  participant Service as getMemberProfile
  participant DB as Supabase (sesión + RLS)
  Front->>Action: solicitar mi perfil
  Action->>Current: validar sesión, estado y rol
  Current-->>Action: usuario | UNAUTHORIZED | FORBIDDEN | INTERNAL_ERROR
  Action-->>Front: ActionResult de error
  Action->>Service: consultar perfil propio
  Service->>DB: SELECT phone y membresía por profile_id
  DB-->>Service: datos propios | error
  Service-->>Action: MemberProfileData | INTERNAL_ERROR
  Action-->>Front: ActionResult<MemberProfileData>
```

## Referencias

- HU: [`HU_consultar_perfil.md`](../../Historias_de_usuarios/portal/HU_consultar_perfil.md).
- Facturas del socio: [`Contrato_invoices.md`](../invoices/Contrato_invoices.md).
- RLS: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
