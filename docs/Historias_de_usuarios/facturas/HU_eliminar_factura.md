# HU-FACTURAS-003 — Eliminar factura

> Estado: Implementada en el código; pendiente prueba de extremo a extremo con Supabase.

## Historia

Como **administrador autorizado**, quiero **eliminar una factura y su PDF después de confirmar la acción**, para **retirar comprobantes cargados por error y mantener consistentes los registros y archivos**.

## Criterios de aceptación

1. Una persona sin sesión recibe `UNAUTHORIZED`; un usuario sin `invoices.manage` recibe `FORBIDDEN`. No se realizan cambios.
2. La eliminación se inicia desde el detalle de una factura encontrada en **Consultar facturas**.
3. Antes de ejecutar, la interfaz advierte que la operación es permanente e identifica el número de factura. Cancelar o cerrar el diálogo no cambia datos.
4. La Action recibe solo el UUID de factura; el servidor vuelve a leer la fila y `file_path`, sin confiar en una ruta enviada por el navegador.
5. Confirmada la operación, se elimina el objeto del bucket privado `invoices` y luego la fila `public.invoices` mediante el cliente de sesión, RLS y auditoría.
6. Si no se puede obtener o eliminar el PDF, no se elimina la fila. Si falla el borrado de la fila después de quitar el archivo, se intenta restaurar el PDF original en la ruta recuperada del registro.
7. Los fallos de compensación se registran en servidor y se devuelven como error; nunca se muestra éxito parcial ni se exponen rutas privadas o contenido del PDF.
8. Si la eliminación tiene éxito, se oculta el detalle, se retira su consulta de caché y se confirma el resultado. Un borrado concurrente que ya quitó la fila se considera finalizado.
9. La Action autentica y autoriza cada solicitud; RLS y Storage son la autoridad final.

## Fuera de alcance

- Eliminación múltiple, recuperación de registros o archivos y edición de facturas.
- Consulta, cambio de estado o descarga administrativa (HU-FACTURAS-002).

## Referencias

- Contrato: [`Contrato_deleteInvoice.md`](../../Contratos/invoices/Contrato_deleteInvoice.md).
- Pantalla: [`invoice-lookup.tsx`](../../../src/features/admin/components/invoice-lookup.tsx).
- RLS y Storage: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–9 | Pendiente validar con Supabase; Action, servicio e interfaz implementados | Parcial | 2026-12-01 |
