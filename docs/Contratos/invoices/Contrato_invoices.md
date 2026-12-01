# Contrato del módulo invoices

## Entidad

`public.invoices` almacena una factura asociada a un registro de `public.members`:

| Campo           | Regla |
| --------------- | ----- |
| `id`            | UUID generado por la base de datos |
| `member_id`     | Socio existente; `ON DELETE RESTRICT` |
| `invoice_number`| Obligatorio, recortado, 1–50 caracteres y único globalmente |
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
| Registrar factura y PDF | `createInvoiceAction` | `invoices.manage` | [`Contrato_createInvoice.md`](./Contrato_createInvoice.md) |

## Referencias

- Modelo y constraints: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- RLS y bucket: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
