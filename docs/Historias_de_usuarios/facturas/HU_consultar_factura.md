# HU-FACTURAS-002 — Consultar y gestionar factura

> Estado: Implementación completa; pendiente prueba de extremo a extremo con Supabase.

## Historia

Como **administrador autorizado**, quiero **buscar una factura por su número, consultar sus datos,
cambiar su estado de pago, descargar el PDF o eliminarla**, para **gestionar comprobantes sin cargar
un listado completo**.

## Criterios de aceptación

1. Dada una persona sin sesión, cuando intenta consultar, cambiar el estado, descargar o eliminar una
   factura, entonces la operación se rechaza con `UNAUTHORIZED`.
2. Dado un usuario autenticado sin `invoices.manage`, cuando intenta una de esas operaciones,
   entonces se rechaza con `FORBIDDEN`.
3. Cuando se abre **Administración → Facturas → Consultar facturas**, entonces solo se presenta el
   buscador; no se consulta ni precarga ninguna factura.
4. Cuando el administrador ingresa un número y envía la búsqueda, entonces se hace una consulta
   exacta por ese número. Escribir o cambiar el texto, por sí solo, no invoca la Action.
5. Si existe la factura, entonces se muestran su número, número de socio, documento, período, monto
   y estado de pago; para facturas históricas sin monto se muestra `No informado`.
6. Si no existe una coincidencia exacta, entonces se informa que la factura no fue encontrada y no
   se muestra el detalle de otra factura.
7. Cuando se solicita descargar la factura encontrada, entonces se genera un enlace firmado
   temporal y el navegador descarga el PDF privado, sin exponer la ruta de Storage.
8. Desde el detalle, el administrador puede cambiar el estado entre **Pagada** y **Pendiente** y
   guardar el cambio. La factura conserva el estado al volver a consultarla y el cambio queda
   auditado.
9. En el portal del socio, las facturas pagadas aparecen en verde con la leyenda **Pagada** y las
    pendientes en amarillo con la leyenda **Pendiente**.
10. Debajo del detalle se muestra una advertencia de eliminación. Al elegir **Eliminar factura**, se
   abre un modal y no se modifica ningún dato hasta confirmar explícitamente.
11. Cuando se confirma la eliminación, entonces se eliminan el registro de `public.invoices` y su
   objeto PDF del bucket privado `invoices`; el detalle se retira de la interfaz y se confirma el
   resultado.
12. Si ocurre un error durante la eliminación, entonces se informa el fallo y no se presenta la
    operación como exitosa. Si falla la eliminación de la fila después de borrar el PDF, se intenta
    restaurar el archivo original.
13. Las Actions autentican y autorizan cada solicitud en el servidor; RLS y las políticas de Storage
    siguen siendo la autoridad final.
14. En el módulo de facturas quedan únicamente las opciones **Consultar facturas** y
    **Registrar factura**. La descarga y eliminación se realizan desde el detalle; no hay una ruta
    independiente para editar otros datos, descargar o eliminar.

## Fuera de alcance

- Listado, paginación o carga anticipada de facturas.
- Búsqueda por socio, período, documento o coincidencia parcial.
- Edición de los datos de factura distintos del estado de pago.
- Eliminación múltiple o recuperación de facturas eliminadas.

## Referencias

- Contrato de consulta, descarga y eliminación: [`Contrato_consultar_factura.md`](../../Contratos/invoices/Contrato_consultar_factura.md).
- Módulo: [`Contrato_invoices.md`](../../Contratos/invoices/Contrato_invoices.md).
- RLS y políticas del bucket privado: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).

## Verificación

| Criterio | Cómo se verificó | Resultado | Fecha |
| -------- | ---------------- | --------- | ----- |
| 1–14 | Pendiente validar con Supabase; lint, tipos y build del código | Parcial | 2026-12-01 |
