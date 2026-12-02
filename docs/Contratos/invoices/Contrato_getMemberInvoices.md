# getMemberInvoices — Consultar historial de facturas del socio

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-004`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Action | `src/actions/member/getMemberInvoices.action.ts` (`getMemberInvoicesAction`) |
| Servicio | `src/core/services/member/getMemberInvoices.service.ts` |
| Permiso | Sesión, rol `member`, sin cambio obligatorio; RLS de membresía |
| Transporte | Server Action |

## Uso desde el front

`useMemberInvoices` en `src/features/member/queries.ts` consume esta Action y cachea el historial por usuario.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `getMemberInvoicesAction` | `src/actions/member/getMemberInvoices.action.ts` | Obtiene el historial propio |

## Input

No recibe input: identifica al socio desde la sesión validada por `getCurrentUser`.

## Éxito

Devuelve `ActionResult<MemberInvoicesData>`, donde `MemberInvoicesData` distingue membresía ausente (`{ hasMembership: false, invoices: [] }`) de historial consultado (`{ hasMembership: true, invoices: MemberInvoiceItem[] }`). Cada factura incluye `id`, `period`, `invoice_number`, `amount`, `is_paid`; orden por período descendente. Monto `null` se muestra como `No informado`.

```json
{ "ok": true, "data": { "hasMembership": true, "invoices": [{ "id": "uuid", "period": "2026-11-01", "invoice_number": "F-2026-001", "amount": 10889.78, "is_paid": false }] }, "message": "Facturas consultadas" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `FORBIDDEN` | No es socio o debe cambiar contraseña | No aplica |
| `INTERNAL_ERROR` | Falla la lectura de membresía o facturas | No aplica |

```json
{ "ok": false, "error": { "code": "FORBIDDEN", "message": "No tienes permiso para realizar esta acción" } }
```

## Autorización y efectos

La Action resuelve el perfil con `getCurrentUser`, exige rol `member` y que no haya cambio pendiente. El servicio busca la membresía asociada al perfil y consulta las facturas con el cliente autenticado y RLS. Solo lectura.

## Efectos secundarios

Solo lectura; no modifica tablas ni Storage.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as getMemberInvoicesAction
  participant Current as getCurrentUser
  participant Service as getMemberInvoices
  participant DB as Supabase (sesión + RLS)
  Front->>Action: solicitar historial
  Action->>Current: validar sesión, perfil y rol
  Current-->>Action: CurrentUser | UNAUTHORIZED | FORBIDDEN | INTERNAL_ERROR
  Action-->>Front: ActionResult de error
  Action->>Service: consultar por profileId
  Service->>DB: buscar membresía y facturas propias
  DB-->>Service: membresía e historial | error
  Service-->>Action: MemberInvoicesData | INTERNAL_ERROR
  Action-->>Front: ActionResult<MemberInvoicesData>
```

## Referencias

- HU: [`HU_portal_facturas.md`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md).
- Descarga: [`Contrato_downloadMemberInvoice.md`](./Contrato_downloadMemberInvoice.md).
- RLS: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
