# extractInvoicePdf — Extraer datos de factura desde PDF

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-001`](../../Historias_de_usuarios/facturas/HU_registrar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Action | `src/actions/invoices/extractInvoicePdf.action.ts` (`extractInvoicePdfAction`) |
| Schema de archivo | `src/core/schemas/invoices/invoicePdfFile.schema.ts` |
| Schema de salida | `src/core/schemas/invoices/extractedInvoicePdf.schema.ts` |
| Servicio | `src/core/services/invoices/extractInvoicePdfData.service.ts` |
| Permiso | `invoices.manage` |
| Transporte | Server Action; no existe Route Handler equivalente |

## Uso desde el front

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `extractInvoicePdfAction` | `src/actions/invoices/extractInvoicePdf.action.ts` | Propone valores al formulario al seleccionar un PDF |
| `ActionResult<T>` | `src/core/types/action-result.ts` | Discrimina éxito y error |
| `ExtractedInvoicePdfData` | `src/core/types/invoices/extractedInvoicePdf.types.ts` | Tipo de los campos extraídos |

El formulario muestra los datos como sugerencias editables. La extracción no registra la factura ni sustituye la validación de `createInvoiceAction`.

## Input

La Action recibe `FormData` con un campo `file` de tipo `File`: requerido, no vacío, MIME `application/pdf`, firma PDF `%PDF-` y tamaño máximo de 10 MiB.

```json
{ "file": "<File: factura.pdf, application/pdf>" }
```

## Éxito

`ActionResult<ExtractedInvoicePdfData>` con `memberNumber`, `documentNumber`, `invoiceNumber`, `period` (`YYYY-MM`) y `amount` (string decimal positivo, hasta 10 dígitos enteros y 2 decimales). El parser lee texto de la primera página; requiere texto seleccionable y el orden del modelo:

```text
Socio N°: S-0001
Documento: 38784197
Factura: TEST-2026-0001-01
Periodo: 2026-01
Monto: $ 10889.78
```

Los valores de socio y documento se usan por el formulario para contrastar con la búsqueda autorizada; la Action de extracción no consulta ni confirma una identidad de socio.

```json
{ "ok": true, "data": { "memberNumber": "S-0001", "documentNumber": "30111222", "invoiceNumber": "F-2026-001", "period": "2026-11", "amount": "10889.78" }, "message": "Datos extraídos del PDF" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `FORBIDDEN` | Falta `invoices.manage` o se deniega el acceso | No aplica |
| `VALIDATION_ERROR` | Archivo inválido o extracción incompleta; incluye `fieldErrors.file` | No aplica |
| `INTERNAL_ERROR` | Fallo inesperado al procesar el PDF | No aplica |

```json
{ "ok": false, "error": { "code": "VALIDATION_ERROR", "message": "Datos inválidos", "fieldErrors": { "file": ["No se pudo leer el PDF"] } } }
```

La respuesta no incluye detalles técnicos ni almacena el archivo.

## Efectos secundarios

No escribe en la base ni en Storage. Lee el contenido en memoria, procesa la primera página con `pdf-parse` y destruye el parser al terminar. No usa OCR.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as extractInvoicePdfAction
  participant Access as getInvoiceManagerClient
  participant Zod as invoicePdfFileSchema
  participant Service as extractInvoicePdfData
  participant Parser as pdf-parse
  Front->>Action: FormData(file)
  Action->>Access: validar sesión y invoices.manage
  Access-->>Action: acceso | error
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: safeParseAsync(file)
  Zod-->>Action: File | fieldErrors
  Action-->>Front: VALIDATION_ERROR (si archivo inválido)
  Action->>Service: extractInvoicePdfData(file)
  Service->>Parser: leer primera página
  Parser-->>Service: texto
  Service-->>Action: campos extraídos | error de extracción
  Action-->>Front: ActionResult<ExtractedInvoicePdfData>
```

## Referencias

- HU: [`HU_registrar_factura.md`](../../Historias_de_usuarios/facturas/HU_registrar_factura.md).
- Registro: [`Contrato_createInvoice.md`](./Contrato_createInvoice.md).
- Formulario: [`create-invoice-form.tsx`](../../../src/features/admin/components/create-invoice-form.tsx).
