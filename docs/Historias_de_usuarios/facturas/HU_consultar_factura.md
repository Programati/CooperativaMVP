# HU-FACTURAS-002 — Consultar y gestionar factura

> Estado: Implementación completa; pendiente prueba de extremo a extremo con Supabase.

## Historia

Como **administrador autorizado**, quiero **buscar una factura por su número, consultar sus datos, cambiar su estado de pago y descargar su PDF**, para **gestionar comprobantes sin cargar un listado completo**.

## Criterios de aceptación

1. Una persona sin sesión recibe `UNAUTHORIZED`; un usuario sin `invoices.manage` recibe `FORBIDDEN`.
2. Al abrir **Administración → Facturas → Consultar facturas**, solo se presenta el buscador; no se consulta ni precarga ninguna factura.
3. Al enviar un número se busca por coincidencia exacta. Escribir o editar el texto no invoca la Action.
4. Si existe la factura se muestran número, número de socio, documento, período, monto y estado; un monto histórico nulo se muestra como `No informado`.
5. Si no existe coincidencia exacta, se informa `NOT_FOUND` sin mostrar datos de otra factura.
6. Desde el detalle se puede cambiar el estado entre **Pagada** y **Pendiente** y guardar. El cambio persiste y queda auditado; el portal del socio refleja el estado con la etiqueta correspondiente.
7. Al solicitar la descarga se genera un enlace firmado temporal y se descarga el PDF privado sin exponer la ruta de Storage.
8. Cada operación vuelve a autenticar y autorizar en servidor; RLS y Storage aplican la autorización final.
9. El módulo administrativo ofrece **Consultar facturas** y **Registrar factura**; no hay listado completo ni rutas independientes para editar o descargar.

## Fuera de alcance

- Registro de factura y PDF (HU-FACTURAS-001).
- Eliminación de factura y PDF (HU-FACTURAS-003).
- Historial y descarga del socio (HU-FACTURAS-004).
- Búsquedas parciales o por socio, período o documento; edición de otros datos; eliminación masiva.

## Referencias

- Contrato: [`Contrato_consultar_factura.md`](../../Contratos/invoices/Contrato_consultar_factura.md).
- Contrato del módulo: [`Contrato_invoices.md`](../../Contratos/invoices/Contrato_invoices.md).
- RLS y Storage: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–9 | Pendiente validar con Supabase; código implementado | Parcial | 2026-12-01 |
