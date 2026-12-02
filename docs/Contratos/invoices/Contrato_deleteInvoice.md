# Contrato — Eliminar factura y PDF

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-003`](../../Historias_de_usuarios/facturas/HU_eliminar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| UI | `src/features/admin/components/invoice-lookup.tsx` |
| Action | `src/actions/invoices/deleteInvoice.action.ts` (`deleteInvoiceAction`) |
| Servicio | `src/core/services/invoices/deleteInvoice.service.ts` (`deleteInvoice`) |
| Permiso | `invoices.manage` |
| Transporte | Server Action |

## Inicio y confirmación

La acción se ofrece debajo del detalle de factura en la pantalla de consulta administrativa. Una alerta avisa que se eliminarán permanentemente el registro y el PDF; el diálogo repite el número de factura. Cancelar o cerrar no modifica datos. Mientras la operación está pendiente, no se permite repetirla ni cerrar el diálogo.

## Uso desde el front

`invoice-lookup.tsx` importa la Action y la invoca solo después de confirmar el diálogo.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `deleteInvoiceAction` | `src/actions/invoices/deleteInvoice.action.ts` | Elimina factura y PDF |

## Input

`deleteInvoiceAction(invoiceId: string)` recibe un UUID. El navegador envía solo el ID, nunca `file_path`.

```json
{ "invoiceId": "00000000-0000-4000-8000-000000000001" }
```

## Autorización

Primero obtiene acceso mediante `getInvoiceManagerClient`, que valida sesión, restricción de cambio de contraseña y permiso `invoices.manage`; luego valida el UUID y llama al servicio. Cada consulta y escritura usa el cliente de sesión y queda sujeta a RLS. Las políticas de Storage restringen los objetos del bucket privado.

## Secuencia y consistencia

El servicio vuelve a leer `id, file_path` de `public.invoices`; nunca acepta una ruta del cliente.

1. Descarga temporalmente el PDF para permitir compensación.
2. Elimina el objeto de `invoices`.
3. Elimina la fila por UUID con el cliente de sesión; trigger de base registra la auditoría.
4. Si la fila no se elimina o falla la escritura, intenta restaurar el PDF en la ruta recuperada. Si Storage no deja obtener o eliminar el PDF, no intenta eliminar la fila.

Ante una eliminación concurrente donde la fila ya no existe, el servicio trata la operación como completada. Los errores de compensación se registran en servidor; la respuesta no revela ruta privada ni contenido del archivo.

## Éxito

`ActionResult<{ invoiceId: string }>` con mensaje `Factura eliminada`.

```json
{ "ok": true, "data": { "invoiceId": "00000000-0000-4000-8000-000000000001" }, "message": "Factura eliminada" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | UUID inválido | No aplica |
| `UNAUTHORIZED` | No hay sesión válida | No aplica |
| `FORBIDDEN` | Falta permiso o RLS deniega la operación | No aplica |
| `NOT_FOUND` | Factura no encontrada al iniciar | No aplica |
| `INTERNAL_ERROR` | Fallo en Storage, base de datos o compensación | No aplica |

```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```

Al tener éxito, el cliente elimina la consulta de TanStack Query correspondiente, oculta el detalle, cierra la confirmación y presenta una notificación. Ante error conserva el detalle y presenta un mensaje visible; no comunica éxito parcial.

## Referencias

- HU: [`HU_eliminar_factura.md`](../../Historias_de_usuarios/facturas/HU_eliminar_factura.md).
- Contrato administrativo: [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md).
- RLS y Storage: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

## Efectos secundarios

Elimina un objeto del bucket privado y una fila de `public.invoices`; puede volver a subir el PDF como compensación. El front quita el detalle de caché y muestra confirmación únicamente tras éxito.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as deleteInvoiceAction
  participant Access as getInvoiceManagerClient
  participant Zod as UUID schema
  participant Service as deleteInvoice
  participant DB as Supabase (sesión + RLS)
  participant Storage
  Front->>Action: invoiceId tras confirmación
  Action->>Access: validar sesión y invoices.manage
  Access-->>Action: cliente | error
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: validar UUID
  Zod-->>Action: UUID | error
  Action-->>Front: VALIDATION_ERROR
  Action->>Service: deleteInvoice(invoiceId)
  Service->>DB: SELECT id, file_path
  DB-->>Service: fila | NOT_FOUND | error
  Service->>Storage: download PDF para respaldo
  Service->>Storage: remove PDF
  Service->>DB: DELETE invoice
  alt error al eliminar fila
    Service->>Storage: restaurar PDF (compensación)
  end
  Service-->>Action: resultado
  Action-->>Front: ActionResult
```
