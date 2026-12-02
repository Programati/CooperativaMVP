# updateInvoicePaymentStatus — Cambiar estado de pago

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-002`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| UI | `src/features/admin/components/invoice-lookup.tsx` |
| Action | `src/actions/invoices/updateInvoicePaymentStatus.action.ts` (`updateInvoicePaymentStatusAction`) |
| Schema | `src/core/schemas/invoices/updateInvoicePaymentStatus.schema.ts` |
| Servicio | `src/core/services/invoices/updateInvoicePaymentStatus.service.ts` |
| Permiso | `invoices.manage` |
| Transporte | Server Action |

## Uso desde el front

`invoice-lookup.tsx` importa y llama a esta Action desde el control del estado de pago.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `updateInvoicePaymentStatusAction` | `src/actions/invoices/updateInvoicePaymentStatus.action.ts` | Guarda el nuevo estado |

## Input

La Action recibe `invoiceId: string` (UUID) e `isPaid: boolean`. `updateInvoicePaymentStatusSchema` valida ambos campos.

```json
{ "invoiceId": "00000000-0000-4000-8000-000000000001", "isPaid": true }
```

## Éxito

`ActionResult<{ invoiceId: string; isPaid: boolean }>` con mensaje `Estado de factura actualizado`.

```json
{ "ok": true, "data": { "invoiceId": "00000000-0000-4000-8000-000000000001", "isPaid": true }, "message": "Estado de factura actualizado" }
```

La operación modifica únicamente `invoices.is_paid`.

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | UUID o booleano inválidos | No aplica |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `FORBIDDEN` | Falta permiso o denegación RLS | No aplica |
| `NOT_FOUND` | La fila no existe | No aplica |
| `INTERNAL_ERROR` | Fallo de base de datos | No aplica |

```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "No se encontró el recurso solicitado" } }
```

## Autorización y efectos

`getInvoiceManagerClient` comprueba sesión, cambio obligatorio de contraseña y `invoices.manage`. El servicio actualiza con el cliente de sesión; RLS autoriza la escritura y el trigger audita el cambio. El detalle y el portal reflejan el nuevo estado en la siguiente consulta/refetch.

## Efectos secundarios

Actualiza `invoices.is_paid`; el trigger de auditoría registra la modificación. No escribe en Storage.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as updateInvoicePaymentStatusAction
  participant Access as getInvoiceManagerClient
  participant Zod as updateInvoicePaymentStatusSchema
  participant Service as updateInvoicePaymentStatus
  participant DB as Supabase (sesión + RLS)
  Front->>Action: invoiceId, isPaid
  Action->>Access: validar sesión y permiso
  Access-->>Action: cliente | error
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: safeParse({invoiceId, isPaid})
  Zod-->>Action: input | error
  Action-->>Front: VALIDATION_ERROR
  Action->>Service: actualizar estado
  Service->>DB: UPDATE invoices.is_paid
  DB-->>Service: fila | NOT_FOUND | error
  Service-->>Action: resultado
  Action-->>Front: ActionResult<{invoiceId, isPaid}>
```

## Referencias

- HU: [`HU_consultar_factura.md`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md).
- Consulta: [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
