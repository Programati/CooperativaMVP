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
| Extraer datos del PDF | `extractInvoicePdfAction` | `invoices.manage` | [`Contrato_createInvoice.md`](./Contrato_createInvoice.md#extracción-de-datos-del-pdf) |
| Registrar factura y PDF | `createInvoiceAction` | `invoices.manage` | [`Contrato_createInvoice.md`](./Contrato_createInvoice.md) |
| Consultar factura por número exacto | `getAdminInvoiceByNumberAction` | `invoices.manage` | [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md) |
| Cambiar estado de pago | `updateInvoicePaymentStatusAction` | `invoices.manage` | [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md#actualización-del-estado-de-pago) |
| Descargar factura administrativa | `getAdminInvoiceDownloadUrlAction` | `invoices.manage` | [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md#descarga) |
| Eliminar factura y PDF | `deleteInvoiceAction` | `invoices.manage` | [`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md#eliminación) |
| Descargar factura del socio | `downloadMemberInvoiceAction` | Sesión y RLS de la membresía | Este contrato, sección [Descarga del socio](#descarga-del-socio) |

## Descarga del socio

`downloadMemberInvoiceAction(invoiceId)` valida la sesión y consulta la factura con el cliente
autenticado, por lo que RLS limita el acceso a la membresía correspondiente. Devuelve una URL
firmada de 60 segundos en lugar de redirigir la navegación de Next.js al archivo. El navegador
inicia la descarga directamente desde el cliente; así la transición de la página no queda pendiente
después de descargar un PDF. Los errores se muestran junto al botón de la factura.

## Referencias

- Modelo y constraints: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- RLS y bucket: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
