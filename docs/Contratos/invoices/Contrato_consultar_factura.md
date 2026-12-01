# Consultar, cambiar estado, descargar y eliminar factura

| Campo | Valor |
| ----- | ----- |
| HU | [`HU-FACTURAS-002`](../../Historias_de_usuarios/facturas/HU_consultar_factura.md) |
| Módulo | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Página | `src/app/admin/invoices/page.tsx` (`/admin/invoices`) |
| UI | `src/features/admin/components/invoice-lookup.tsx` |
| Permiso | `invoices.manage` |

## Comportamiento de la página

Al entrar, el servidor valida sesión y permiso, y presenta únicamente el campo para ingresar el
número de factura. No se consulta, lista ni precarga ninguna factura. El cliente no invoca la Action
de consulta al montar ni al escribir: la ejecuta al enviar el formulario.

La búsqueda usa igualdad exacta sobre `invoices.invoice_number`; no admite coincidencias parciales
ni devuelve listas. TanStack Query conserva el resultado por usuario y número durante 5 minutos,
pero es inmediatamente obsoleto y se vuelve a validar en cada envío. No se vuelve a consultar
automáticamente al recuperar foco o conexión. Al editar el campo se oculta el resultado anterior; una
nueva consulta solo se activa cuando se envía el formulario. La clave incluye el usuario autenticado
para no compartir detalles entre sesiones, y el detalle se oculta mientras se valida.

Si existe el número, el detalle presenta el número de socio, documento, período, monto y estado de
pago. Los montos históricos `NULL` se muestran como `No informado`. El administrador puede cambiar
el estado entre pagada y pendiente desde el detalle. Si no existe, se informa `NOT_FOUND` sin mostrar
datos de otra factura. La respuesta no incluye `file_path` ni una URL de descarga.

## Actions

| Operación | Action | Autorización |
| --------- | ------ | ------------ |
| Consultar por número exacto | `getAdminInvoiceByNumberAction` | Sesión y `invoices.manage` |
| Cambiar estado de pago | `updateInvoicePaymentStatusAction` | Sesión y `invoices.manage` |
| Obtener enlace temporal de descarga | `getAdminInvoiceDownloadUrlAction` | Sesión y `invoices.manage` |
| Eliminar factura y PDF | `deleteInvoiceAction` | Sesión y `invoices.manage` |

Cada Action vuelve a comprobar sesión, restricción de cambio de contraseña y permiso mediante
`getInvoiceManagerClient`. RLS se aplica además a las consultas; las políticas de Storage permiten
la descarga/eliminación solo a administradores con `invoices.manage`.

## Consulta exacta

### Entrada

`getAdminInvoiceByNumberAction(invoiceNumber: string)` valida y recorta el número:

| Regla | Valor |
| ----- | ----- |
| Longitud | 1–50 caracteres |
| Coincidencia | Exacta con `public.invoices.invoice_number` |
| Consultas al abrir o escribir | Ninguna consulta de facturas |

### Éxito

`ActionResult<AdminInvoiceDetails>`:

```ts
type AdminInvoiceDetails = {
  invoiceId: string;
  invoiceNumber: string;
  memberNumber: string;
  documentNumber: string;
  period: string;
  amount: number | null;
  isPaid: boolean;
};
```

Solo se devuelven los campos que necesita la interfaz. El PDF se recupera mediante otra Action.

### Errores

| Código | Significado |
| ------ | ----------- |
| `VALIDATION_ERROR` | Número vacío o mayor a 50 caracteres |
| `UNAUTHORIZED` | No hay una sesión válida |
| `FORBIDDEN` | No tiene `invoices.manage` |
| `NOT_FOUND` | No existe una factura con ese número exacto |
| `INTERNAL_ERROR` | Fallo al consultar factura o socio |

## Actualización del estado de pago

El detalle ofrece un interruptor **Pendiente/Pagada** y un botón explícito para guardar. La Action
`updateInvoicePaymentStatusAction(invoiceId, isPaid)` valida el UUID y el booleano, vuelve a
comprobar la sesión y `invoices.manage`, y modifica únicamente `invoices.is_paid`. RLS conserva la
autorización administrativa y el trigger registra el cambio en auditoría. Los registros antiguos
quedan como pendientes por el `DEFAULT false` de la migración.

El socio ve el estado en su historial: verde para **Pagada** y amarillo para **Pendiente**.

`ActionResult<{ invoiceId: string; isPaid: boolean }>`:

- `VALIDATION_ERROR`: UUID o estado inválido.
- `UNAUTHORIZED` / `FORBIDDEN`: sesión o permiso inválido.
- `NOT_FOUND`: la factura ya no existe.
- `INTERNAL_ERROR`: fallo al actualizar la fila.

## Descarga

`getAdminInvoiceDownloadUrlAction(invoiceId: string)` recibe un UUID, vuelve a leer `file_path`
desde la fila autorizada y genera una URL firmada del bucket privado `invoices` con vigencia de
60 segundos y descarga forzada. La ruta de Storage nunca se envía al cliente.

La descarga se habilita desde el detalle consultado. El enlace temporal no se guarda en caché ni en
la base de datos. Los fallos se muestran como un error visible en el detalle.

## Eliminación

### Confirmación

La sección de precaución se muestra debajo del detalle. El botón abre un `AlertDialog` que repite el
número de factura y advierte que se borrarán permanentemente la fila y el PDF. Cancelar o cerrar el
modal no produce cambios.

### Ejecución y consistencia

`deleteInvoiceAction(invoiceId: string)` acepta únicamente el UUID. El servicio vuelve a leer de la
base el registro y `file_path`; nunca confía en una ruta enviada por el navegador. Luego:

1. Descarga una copia temporal del PDF desde Storage.
2. Elimina el objeto del bucket privado.
3. Elimina la fila de `public.invoices` con el cliente de sesión, RLS y trigger de auditoría.
4. Si el borrado de la fila falla, intenta restaurar el PDF original en la misma ruta. Un fallo de
   compensación se registra en el servidor y se devuelve como error; no se informa éxito parcial.

Si Storage no permite obtener o eliminar el PDF, no se intenta eliminar la fila. Si la eliminación
de la fila falla, el servicio intenta restaurar el PDF. Los errores de compensación se registran y
se devuelven como error para conciliación manual; no se informa éxito parcial. Los errores técnicos
no incluyen contenido del PDF ni la ruta privada en la respuesta al cliente. Un borrado concurrente
que ya haya retirado la fila se trata como finalizado.

### Resultado

`ActionResult<{ invoiceId: string }>`:

- `NOT_FOUND`: la factura ya no existe.
- `UNAUTHORIZED` / `FORBIDDEN`: sesión o permiso inválido.
- `VALIDATION_ERROR`: UUID inválido.
- `INTERNAL_ERROR`: fallo de Storage, base de datos o compensación.

Al confirmar el éxito, el cliente elimina la consulta correspondiente de TanStack Query, oculta el
detalle y muestra una notificación Sonner. No existe una ruta de edición ni una página separada de
eliminación o descarga.

## Referencias de implementación

- Action de búsqueda: [`getAdminInvoiceByNumberAction`](../../../src/actions/invoices/getAdminInvoiceByNumber.action.ts).
- Servicio de búsqueda: [`getAdminInvoiceByNumber`](../../../src/core/services/invoices/getAdminInvoiceByNumber.service.ts).
- Action y servicio de estado: [`updateInvoicePaymentStatusAction`](../../../src/actions/invoices/updateInvoicePaymentStatus.action.ts) y [`updateInvoicePaymentStatus`](../../../src/core/services/invoices/updateInvoicePaymentStatus.service.ts).
- Action de descarga: [`getAdminInvoiceDownloadUrlAction`](../../../src/actions/invoices/getAdminInvoiceDownloadUrl.action.ts).
- Action y servicio de eliminación: [`deleteInvoiceAction`](../../../src/actions/invoices/deleteInvoice.action.ts) y [`deleteInvoice`](../../../src/core/services/invoices/deleteInvoice.service.ts).
- Políticas de acceso: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Contrato general: [`Contrato_invoices.md`](./Contrato_invoices.md).
