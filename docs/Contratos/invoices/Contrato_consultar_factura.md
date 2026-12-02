# getAdminInvoiceByNumber — Consultar factura por número exacto

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-002`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Página/UI | `src/app/admin/invoices/page.tsx`; `src/features/admin/components/invoice-lookup.tsx` |
| Action | `src/actions/invoices/getAdminInvoiceByNumber.action.ts` (`getAdminInvoiceByNumberAction`) |
| Schema | `src/core/schemas/invoices/invoiceNumber.schema.ts` (`invoiceNumberSchema`) |
| Servicio | `src/core/services/invoices/getAdminInvoiceByNumber.service.ts` |
| Permiso | `invoices.manage` |
| Transporte | Server Action; no existe Route Handler equivalente |

## Comportamiento

La página valida sesión y permiso y muestra solo el campo de búsqueda; no lista ni precarga facturas. La Action solo se invoca al enviar el formulario. Busca igualdad exacta por `invoices.invoice_number`. TanStack Query conserva el resultado por usuario y número; la consulta se revalida al enviar y se oculta el resultado anterior cuando cambia el texto.

## Uso desde el front

`src/features/admin/invoices/queries.ts` llama a la Action desde `useAdminInvoiceByNumber`; `invoice-lookup.tsx` consume el hook.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `getAdminInvoiceByNumberAction` | `src/actions/invoices/getAdminInvoiceByNumber.action.ts` | Busca la factura exacta |
| `ActionResult<T>` | `src/core/types/action-result.ts` | Tipo de caché para la respuesta |
| `AdminInvoiceDetails` | `src/core/types/invoices/adminInvoice.types.ts` | Tipo del detalle consultado |

## Input

`getAdminInvoiceByNumberAction(invoiceNumber: string)`: string recortado, de 1 a 50 caracteres.

```json
{ "invoiceNumber": "F-2026-001" }
```

## Éxito

`ActionResult<AdminInvoiceDetails>`:

```ts
type AdminInvoiceDetails = {
  invoiceId: string;
  invoiceNumber: string;
  memberNumber: string;
  documentNumber: string;
  period: string;
  amount: number | null;
  isPaid: boolean;
};
```

No incluye `file_path` ni enlace de descarga. Los montos históricos nulos se muestran como `No informado`.

```json
{ "ok": true, "data": { "invoiceId": "uuid", "invoiceNumber": "F-2026-001", "memberNumber": "S-0001", "documentNumber": "30111222", "period": "2026-11-01", "amount": 10889.78, "isPaid": false }, "message": "Factura consultada" }
```

## Errores

- `VALIDATION_ERROR`: número vacío o mayor a 50 caracteres; incluye `fieldErrors`.
- `UNAUTHORIZED`: no hay sesión válida.
- `FORBIDDEN`: falta `invoices.manage` o se deniega por RLS.
- `NOT_FOUND`: no existe número exacto.
- `INTERNAL_ERROR`: falla la consulta de factura o socio.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | Número vacío o mayor a 50 caracteres | No aplica |
| `UNAUTHORIZED` | No hay sesión válida | No aplica |
| `FORBIDDEN` | Falta permiso o RLS deniega acceso | No aplica |
| `NOT_FOUND` | No existe el número exacto | No aplica |
| `INTERNAL_ERROR` | Falla la consulta | No aplica |

```json
{ "ok": false, "error": { "code": "NOT_FOUND", "message": "No se encontró el recurso solicitado" } }
```

## Autorización y efectos

La Action usa `getInvoiceManagerClient`, que valida sesión, cambio obligatorio de contraseña y permiso `invoices.manage`. El servicio consulta la factura y los campos mínimos del socio mediante el cliente autenticado y RLS. Es una operación de solo lectura.

## Efectos secundarios

Solo lectura; no cambia la base ni Storage.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as getAdminInvoiceByNumberAction
  participant Access as getInvoiceManagerClient
  participant Zod as invoiceNumberSchema
  participant Service as getAdminInvoiceByNumber
  participant DB as Supabase (sesión + RLS)
  Front->>Action: invoiceNumber
  Action->>Access: validar sesión y permiso
  Access-->>Action: cliente | ActionResult de acceso
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: safeParse(invoiceNumber)
  Zod-->>Action: número recortado | fieldErrors
  Action-->>Front: VALIDATION_ERROR
  Action->>Service: buscar número exacto
  Service->>DB: SELECT invoice + member fields
  DB-->>Service: factura/socio | NOT_FOUND | error
  Service-->>Action: AdminInvoiceDetails | ActionResult de error
  Action-->>Front: ActionResult<AdminInvoiceDetails>
```

## Referencias

- HU: [`HU_consultar_factura.md`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md).
- Cambio de estado: [`Contrato_updateInvoicePaymentStatus.md`](./Contrato_updateInvoicePaymentStatus.md).
- Descarga administrativa: [`Contrato_downloadAdminInvoice.md`](./Contrato_downloadAdminInvoice.md).
- Eliminación: [`Contrato_deleteInvoice.md`](./Contrato_deleteInvoice.md).
