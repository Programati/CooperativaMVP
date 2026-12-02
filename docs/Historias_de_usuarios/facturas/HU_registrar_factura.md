# HU-FACTURAS-001 — Registrar factura

> Estado: Parcialmente implementada; pendiente prueba de extremo a extremo con Supabase.

## Historia

Como **administrador autorizado**, quiero **registrar una factura para un socio y adjuntar su
archivo PDF**, para **que el socio pueda consultar y descargar el comprobante desde su portal**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta registrar una factura, entonces recibe
   `UNAUTHORIZED` y no se realizan cambios.
2. Dado un usuario autenticado sin `invoices.manage`, cuando intenta registrar una factura,
   entonces recibe `FORBIDDEN` y no se realizan cambios.
3. Dado un administrador autorizado, cuando abre **Administración → Facturas → Registrar factura**,
   entonces puede buscar y seleccionar un socio por número, apellido, nombre o documento, ingresar
   el número, monto y período, elegir si la factura está pagada o pendiente, y adjuntar un PDF que
   complete los datos disponibles del modelo conocido cuando su texto sea legible. El estado inicia
   como pendiente, pero puede elegirse pagada.
4. Cuando se envían los datos, entonces se valida que el socio exista (activo o inactivo), el número
   tenga entre 1 y 50 caracteres después de quitar espacios externos, el monto sea positivo con hasta
   2 decimales, el estado sea pagada o pendiente, el período sea cualquier mes válido y el archivo
   sea un PDF de hasta 10 MiB.
5. Cuando la factura se registra correctamente, entonces se guarda una fila vinculada al socio y el
   archivo queda en el bucket privado `invoices`; la ruta guardada en `invoices.file_path` coincide
   con el nombre del objeto en Storage, el monto y el estado de pago quedan persistidos, y la
   interfaz confirma la carga mostrando el resumen de la factura y una notificación de éxito.
6. Dado que ya existe una factura con el mismo número o para el mismo socio y período, cuando se
   intenta registrar otra, entonces se devuelve `CONFLICT` y se elimina el PDF recién subido; si la
   eliminación falla, se informa un error interno y se registra la ruta para conciliación.
7. Cuando el registro termina correctamente para un socio activo, entonces la factura aparece en
   su listado al actualizarse la consulta y este puede descargar únicamente sus propios archivos
   mediante un enlace firmado de corta duración. Para un socio inactivo, la factura queda guardada,
   pero el acceso al portal sigue sujeto a que la membresía esté activa.
8. Dada una falla al persistir la fila después de subir el archivo, cuando termina la operación,
   entonces se intenta eliminar el objeto subido; si también falla la compensación, se registra el
   error para su conciliación y no se informa éxito.
9. Cuando una validación de campo falla, entonces la interfaz muestra el error junto al campo
   correspondiente; los errores generales se muestran en el formulario.
10. Al escribir en la búsqueda de socios, si hay resultados vigentes para el mismo usuario y término
    en TanStack Query, entonces se muestran desde caché; si no, se consulta solo una búsqueda
    limitada de socios autorizada, sin cargar la lista completa al abrir la página.
11. Cuando se selecciona un PDF, entonces la interfaz muestra claramente su nombre y un indicador
    verde de archivo cargado.
12. Cuando el PDF incluye texto seleccionable con los campos `Socio N°`, `Documento`, `Factura`,
    `Periodo` y `Monto`, entonces el formulario extrae sus valores, verifica socio y documento contra
    los datos autorizados y permite revisar/editar antes de guardar. Si el PDF es una imagen o no
    coincide con el modelo, entonces informa el problema y permite completar los datos manualmente.

## Fuera de alcance

- Consulta y gestión administrativa (HU-FACTURAS-002), eliminación administrativa (HU-FACTURAS-003), e historial/descarga del socio (HU-FACTURAS-004); edición de facturas.
- Generación del PDF, procesamiento o conciliación automática de pagos, y notificaciones.
- OCR de PDFs escaneados como imágenes.
- Cambio de los estados de cuenta o membresía del socio.

## Alcance actual y pendientes

- **Permiso previsto:** `invoices.manage`, validado en la Server Action y aplicado por RLS.
- **Implementado relacionado:** el modelo `invoices`, sus restricciones, auditoría, bucket privado
  `invoices` y políticas RLS; el portal del socio ya lista facturas y genera descargas autorizadas.
- **Implementado:** búsqueda cacheada y protegida de socios, extracción del modelo de PDF con
  revisión manual, persistencia del monto, estado de pago y PDF privado, y compensación de Storage
  ante fallas confirmadas de base de datos.
- El estado `is_paid` es `false` por defecto para facturas existentes y nuevas, y puede actualizarse
  desde **Consultar facturas**.
- **Pendiente:** aplicar las migraciones de búsqueda y monto en Supabase y realizar las pruebas de
  extremo a extremo de registro, consulta y eliminación.
- **Reglas acordadas:** se permiten facturas para socios activos e inactivos y cualquier mes válido,
  incluidos períodos futuros.

## Referencias

- Historias relacionadas: HU-FACTURAS-002 [consulta y gestión](./HU_consultar_factura.md), HU-FACTURAS-003 [eliminación](./HU_eliminar_factura.md) y HU-FACTURAS-004 [portal del socio](./HU_portal_facturas.md).

- Contrato de registro: [`Contrato_createInvoice.md`](../../Contratos/invoices/Contrato_createInvoice.md).
- Extracción del PDF: [`Contrato_extractInvoicePdf.md`](../../Contratos/invoices/Contrato_extractInvoicePdf.md).
- Búsqueda de socios: [`Contrato_searchInvoiceMembers.md`](../../Contratos/invoices/Contrato_searchInvoiceMembers.md).
- Esquema y restricciones: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Persistencia del monto: [`add_invoice_amount`](../../../supabase/migrations/20261201000000_add_invoice_amount.sql).
- Estado de pago: [`add_invoice_payment_status`](../../../supabase/migrations/20261201010000_add_invoice_payment_status.sql).
- Políticas de acceso y bucket: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Consulta de facturas del socio: [`getMemberInvoices`](../../../src/core/services/member/getMemberInvoices.service.ts).
- Descarga de factura del socio: [`downloadMemberInvoiceAction`](../../../src/actions/invoices/downloadMemberInvoice.action.ts).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–12     | `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build` y extracción con el PDF fixture; falta prueba con Supabase | Parcial | 2026-12-01 |
