# getAdminInvoiceDownloadUrl — Descargar factura (administración)

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-002`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| UI | `src/features/admin/components/invoice-lookup.tsx` |
| Action | `src/actions/invoices/getAdminInvoiceDownloadUrl.action.ts` (`getAdminInvoiceDownloadUrlAction`) |
| Schema | UUID con Zod dentro de la Action |
| Permiso | `invoices.manage` |
| Transporte | Server Action |

## Uso desde el front

`invoice-lookup.tsx` llama a esta Action al solicitar la descarga desde el detalle.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `getAdminInvoiceDownloadUrlAction` | `src/actions/invoices/getAdminInvoiceDownloadUrl.action.ts` | Obtiene el enlace temporal |

## Input

Recibe `invoiceId: string`, UUID.

```json
{ "invoiceId": "00000000-0000-4000-8000-000000000001" }
```

## Éxito

`ActionResult<{ url: string }>`; devuelve una URL firmada de 60 segundos para descargar desde el bucket privado `invoices`.

```json
{ "ok": true, "data": { "url": "https://storage.example/signed-url" }, "message": "Enlace de descarga generado" }
```

## Errores

| Código | Cuándo | HTTP (API) |
| ------ | ------ | ---------- |
| `VALIDATION_ERROR` | UUID inválido | No aplica |
| `UNAUTHORIZED` | No hay sesión | No aplica |
| `FORBIDDEN` | Falta permiso | No aplica |
| `NOT_FOUND` | No existe la factura | No aplica |
| `INTERNAL_ERROR` | Falla la lectura o generación de URL | No aplica |

```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```

## Autorización y efectos

`getInvoiceManagerClient` valida sesión, cambio obligatorio de contraseña y `invoices.manage`. La Action vuelve a leer `file_path` bajo RLS, genera la URL con descarga forzada y no envía `file_path` al cliente. La URL temporal no se cachea en la base de datos.

## Efectos secundarios

Genera una URL firmada temporal; no modifica la base ni el archivo. La URL no se persiste.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as getAdminInvoiceDownloadUrlAction
  participant Access as getInvoiceManagerClient
  participant Zod as UUID schema
  participant DB as Supabase (sesión + RLS)
  participant Storage
  Front->>Action: invoiceId
  Action->>Access: validar sesión y permiso
  Access-->>Action: cliente | error
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: validar UUID
  Zod-->>Action: UUID | error
  Action-->>Front: VALIDATION_ERROR
  Action->>DB: SELECT file_path
  DB-->>Action: ruta | NOT_FOUND | error
  Action->>Storage: createSignedUrl (60 s, download)
  Storage-->>Action: URL | error
  Action-->>Front: ActionResult<{url}>
```

## Referencias

- HU: [`HU_consultar_factura.md`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md).
- Consulta: [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md).
