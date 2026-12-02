# Contrato del módulo invoices

## Entidad

`public.invoices` almacena una factura asociada a un registro de `public.members`:

| Campo           | Regla |
| --------------- | ----- |
| `id`            | UUID generado por la base de datos |
| `member_id`     | Socio existente; `ON DELETE RESTRICT` |
| `invoice_number`| Obligatorio, recortado, 1–50 caracteres y único globalmente |
| `amount`        | Monto positivo en pesos, precisión de 2 decimales; nullable solo para facturas históricas |
| `is_paid`       | Booleano no nulo; `true` = pagada, `false` = pendiente; por defecto `false` |
| `period`        | Obligatorio; fecha correspondiente al primer día del mes |
| `file_path`     | Obligatorio, único, ruta PDF dentro del bucket `invoices` |
| `created_at` / `updated_at` | Gestionados por la base de datos |

Solo puede haber una factura por combinación de socio y período. Los constraints de base de datos
son la autoridad final ante solicitudes simultáneas.

## Acceso y archivo

- La escritura y consulta administrativa requieren `invoices.manage`, aplicada mediante RLS.
- Un socio solo puede consultar y descargar sus propias facturas según su membresía vigente.
- Los PDF se almacenan en el bucket privado `invoices`, con límite de 10 MiB y MIME permitido
  `application/pdf`.
- Las descargas usan enlaces firmados de corta duración; no se exponen rutas públicas permanentes.
- Los cambios de `public.invoices` quedan registrados por el trigger de auditoría.

## Actions

| Operación | Action | Permiso | Contrato |
| --------- | ------ | ------- | -------- |
| Buscar socios para registrar factura | `searchInvoiceMembersAction` | `invoices.manage` | [`Contrato_searchInvoiceMembers.md`](./Contrato_searchInvoiceMembers.md) |
| Extraer datos del PDF | `extractInvoicePdfAction` | `invoices.manage` | [`Contrato_extractInvoicePdf.md`](./Contrato_extractInvoicePdf.md) |
| Registrar factura y PDF | `createInvoiceAction` | `invoices.manage` | [`Contrato_createInvoice.md`](./Contrato_createInvoice.md) |
| Consultar factura por número exacto | `getAdminInvoiceByNumberAction` | `invoices.manage` | [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md) |
| Cambiar estado de pago | `updateInvoicePaymentStatusAction` | `invoices.manage` | [`Contrato_updateInvoicePaymentStatus.md`](./Contrato_updateInvoicePaymentStatus.md) |
| Descargar factura administrativa | `getAdminInvoiceDownloadUrlAction` | `invoices.manage` | [`Contrato_downloadAdminInvoice.md`](./Contrato_downloadAdminInvoice.md) |
| Eliminar factura y PDF | `deleteInvoiceAction` | `invoices.manage` | [`Contrato_deleteInvoice.md`](./Contrato_deleteInvoice.md) |
| Consultar historial del socio | `getMemberInvoicesAction` | Sesión y RLS de la membresía | [`Contrato_getMemberInvoices.md`](./Contrato_getMemberInvoices.md) |
| Descargar factura del socio | `downloadMemberInvoiceAction` | Sesión y RLS de la membresía | [`Contrato_downloadMemberInvoice.md`](./Contrato_downloadMemberInvoice.md) |

## Historias del módulo

- [`HU-FACTURAS-001 — Registrar factura`](../../Historias_de_usuarios/facturas/HU_registrar_factura.md).
- [`HU-FACTURAS-002 — Consultar y gestionar factura`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md).
- [`HU-FACTURAS-003 — Eliminar factura`](../../Historias_de_usuarios/facturas/HU_eliminar_factura.md).
- [`HU-FACTURAS-004 — Consultar y descargar mis facturas`](../../Historias_de_usuarios/facturas/HU_portal_facturas.md).

## Referencias

- Modelo y constraints: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- RLS y bucket: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

## Errores

Los códigos y mensajes siguen el [catálogo de errores](../Contrato_errors.md).

```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
