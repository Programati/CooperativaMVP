# downloadMemberInvoice — Descargar factura del socio

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-004`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| UI | `src/features/member/components/member-invoice-download-button.tsx` |
| Action | `src/actions/invoices/downloadMemberInvoice.action.ts` (`downloadMemberInvoiceAction`) |
| Permiso | Sesión válida y acceso propio por RLS |
| Transporte | Server Action |

## Uso desde el front

El botón de descarga del portal importa y llama directamente a la Action.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `downloadMemberInvoiceAction` | `src/actions/invoices/downloadMemberInvoice.action.ts` | Obtiene la URL firmada del PDF propio |

## Input

Recibe `invoiceId: string`, UUID.

```json
{ "invoiceId": "00000000-0000-4000-8000-000000000001" }
```

## Éxito

`ActionResult<{ url: string }>` con URL firmada de 60 segundos y descarga forzada desde `invoices`.

```json
{ "ok": true, "data": { "url": "https://storage.example/signed-url" }, "message": "Enlace de descarga generado" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | UUID inválido | No aplica |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `NOT_FOUND` | La fila no existe o RLS la oculta | No aplica |
| `INTERNAL_ERROR` | Falla Auth, lectura o Storage | No aplica |

No devuelve `FORBIDDEN` explícito para IDs que RLS oculta.

```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "No se encontró el recurso solicitado" } }
```

## Autorización y efectos

La Action valida UUID y sesión con `auth.getUser`, consulta `file_path` con cliente autenticado y RLS, y crea el enlace firmado. No devuelve la ruta interna. El cliente descarga directamente desde el botón.

## Efectos secundarios

Genera una URL firmada temporal; no modifica la base ni el archivo y no persiste la URL.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as downloadMemberInvoiceAction
  participant Auth as Supabase Auth
  participant Zod as UUID schema
  participant DB as Supabase (RLS)
  participant Storage
  Front->>Action: invoiceId
  Action->>Zod: validar UUID
  Zod-->>Action: UUID | error
  Action-->>Front: VALIDATION_ERROR
  Action->>Auth: auth.getUser()
  Auth-->>Action: usuario | UNAUTHORIZED | error
  Action-->>Front: ActionResult de error
  Action->>DB: SELECT file_path para invoiceId
  DB-->>Action: ruta visible | NOT_FOUND | error
  Action->>Storage: createSignedUrl (60 s, download)
  Storage-->>Action: URL | error
  Action-->>Front: ActionResult<{url}>
```

## Referencias

- HU: [`HU_portal_facturas.md`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md).
- Historial: [`Contrato_getMemberInvoices.md`](./Contrato_getMemberInvoices.md).
- RLS y Storage: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
