# HU-FACTURAS-004 — Consultar y descargar mis facturas

> Estado: Implementada en el código; pendiente prueba de extremo a extremo con Supabase.

## Historia

Como **socio con una membresía activa**, quiero **consultar mi historial de facturas, ver sus importes y estados y descargar cada comprobante**, para **revisar los cargos de la cooperativa**.

## Criterios de aceptación

1. La página **Portal → Mis facturas** requiere sesión de socio y redirige según corresponda a inicio de sesión, cambio obligatorio de contraseña o inicio de su rol.
2. El servidor consulta únicamente la membresía asociada al perfil autenticado y sus facturas; RLS restringe los registros a esa membresía.
3. El historial ordena por período descendente y muestra período, número, monto, estado y acción de descarga. Un monto nulo se presenta como `No informado`.
4. Las facturas pagadas se identifican como **Pagada** en verde y las pendientes como **Pendiente** en amarillo.
5. Si no se encuentra una membresía, se informa que no hay membresía activa; si no hay facturas, se presenta un estado vacío. Los errores de consulta se muestran en la página.
6. La descarga valida el UUID y la sesión, busca el registro bajo RLS y devuelve un enlace firmado de 60 segundos para descarga. No se publica ni se envía una ruta de Storage.
7. La descarga solo permite acceder a facturas propias. Un ID ajeno o inexistente no permite obtener el archivo.

## Fuera de alcance

- Registro, consulta administrativa, cambio de estado y eliminación de facturas.
- Solicitud o procesamiento de pagos y notificaciones.

## Referencias

- Contrato de historial: [`Contrato_getMemberInvoices.md`](../../Contratos/invoices/Contrato_getMemberInvoices.md).
- Contrato de descarga: [`Contrato_downloadMemberInvoice.md`](../../Contratos/invoices/Contrato_downloadMemberInvoice.md).
- Módulo: [`Contrato_invoices.md`](../../Contratos/invoices/Contrato_invoices.md).
- Página: [`src/app/portal/invoices/page.tsx`](../../../src/app/portal/invoices/page.tsx).
- RLS y Storage: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–7 | Pendiente validar con Supabase; código implementado | Parcial | 2026-12-01 |
