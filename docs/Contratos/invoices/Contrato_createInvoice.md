# createInvoice — Registrar factura

| Campo      | Valor |
| ---------- | ----- |
| HU         | [`HU-FACTURAS-001`](../../Historias_de_usuarios/facturas/HU_registrar_factura.md) |
| Módulo     | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Action     | `src/actions/invoices/createInvoice.action.ts` (`createInvoiceAction`) |
| Schema     | `src/core/schemas/invoices/createInvoice.schema.ts` (`createInvoiceSchema`) |
| Servicio   | `src/core/services/invoices/createInvoice.service.ts` |
| Permiso    | `invoices.manage` |
| Transporte | Server Action; no existe un Route Handler equivalente |

El formulario delega campos y extracción/verificación del PDF en componentes y un hook para mantener
su responsabilidad de coordinación legible. La convención y el motivo se explican en
[Stack tecnológico — organización de flujos](../../STACK.md#organización-de-flujos); esto no cambia el
contrato observable de registro.

## Uso desde el front

Formulario en **Administración → Facturas → Registrar factura**. Envía los campos mediante
`FormData`; el archivo no se convierte a base64 ni se guarda en el navegador.

| Import                 | Ruta | Para qué |
| ---------------------- | ---- | -------- |
| `createInvoiceAction`  | `src/actions/invoices/createInvoice.action.ts` | Registra la factura y su PDF |
| `useInvoiceMemberSearch` | `src/features/admin/invoices/queries.ts` | Busca socios y reutiliza resultados por sesión y término |
| `ActionResult<T>`      | `src/core/types/action-result.ts` | Tipa éxito o error (`code`, `fieldErrors`) |
| `CreateInvoiceData`    | `src/core/types/invoices/createInvoice.types.ts` | Datos públicos del resultado exitoso |

La respuesta no incluye `file_path`, contenido del archivo ni una URL firmada. La extracción del PDF se documenta en [`Contrato_extractInvoicePdf.md`](./Contrato_extractInvoicePdf.md); la descarga administrativa, en [`Contrato_downloadAdminInvoice.md`](./Contrato_downloadAdminInvoice.md), y la del socio, en [`Contrato_downloadMemberInvoice.md`](./Contrato_downloadMemberInvoice.md).

## Búsqueda del socio

La página no carga una lista completa de socios al abrirse. El formulario busca después de escribir
al menos 2 caracteres, con un debounce de 300 ms, por número de socio, nombre, apellido o documento.
La acción [`searchInvoiceMembersAction`](./Contrato_searchInvoiceMembers.md) devuelve hasta 20
coincidencias, incluyendo socios activos e inactivos.

TanStack Query almacena las coincidencias por usuario autenticado y término normalizado durante
5 minutos (30 minutos de retención en memoria). Un término coincidente y vigente se sirve desde
caché; si no está o caducó, se vuelve a consultar. La página y la selección no descargan todos los
socios al navegador.

## Input

La Action recibe `FormData` con estos campos:

| Campo           | Tipo en `FormData` | Reglas | Requerido |
| --------------- | ----------------- | ------ | --------- |
| `memberId`      | `string`          | UUID de una fila existente en `members`, activa o inactiva | Sí |
| `invoiceNumber` | `string`          | Se recortan espacios externos; 1–50 caracteres; único globalmente | Sí |
| `amount`        | `string`          | Monto positivo en pesos, máximo 2 decimales y hasta 10 dígitos enteros | Sí |
| `isPaid`        | `string`          | `"true"` (pagada) o `"false"` (pendiente); se persiste como booleano | Sí; predeterminado `"false"` |
| `period`        | `string`          | Cualquier mes válido `YYYY-MM`, pasado, actual o futuro; se persiste como el primer día del mes | Sí |
| `file`          | `File`            | PDF, entre 1 byte y 10 MiB; MIME `application/pdf` y firma PDF válida | Sí |

Representación ilustrativa de `FormData` (el campo `file` es un objeto `File`, no una cadena):

```json
{ "memberId": "uuid", "invoiceNumber": "F-2026-001", "amount": "10889.78", "isPaid": "false", "period": "2026-11", "file": "<File: factura.pdf>" }
```

Se admiten socios activos e inactivos; no se limita el período a meses pasados.
El estado se elige con un interruptor, que inicia como pendiente; puede modificarse después desde
**Consultar facturas**.

## Éxito

`ActionResult<CreateInvoiceData>`, donde:

```ts
type CreateInvoiceData = {
  invoiceId: string;
  memberId: string;
  invoiceNumber: string;
  amount: number;
  isPaid: boolean;
  period: string; // YYYY-MM-01
};
```

```json
{
  "ok": true,
  "data": {
    "invoiceId": "uuid",
    "memberId": "uuid",
    "invoiceNumber": "F-2026-001",
    "amount": 10889.78,
    "isPaid": false,
    "period": "2026-11-01"
  },
  "message": "Factura registrada"
}
```

El resultado no expone la ruta interna del archivo ni concede acceso de descarga.

## Errores

| code               | Cuándo | message | HTTP |
| ------------------ | ------ | ------- | ---- |
| `UNAUTHORIZED`     | No hay sesión activa | Necesitas iniciar sesión para continuar | No aplica |
| `FORBIDDEN`        | La sesión no tiene `invoices.manage` o RLS deniega la escritura | No tienes permiso para realizar esta acción | No aplica |
| `VALIDATION_ERROR` | ID, número, monto, estado de pago, período, archivo o formato de extracción inválido | Datos inválidos; incluye `fieldErrors` | No aplica |
| `NOT_FOUND`        | El `memberId` no corresponde a un socio existente | No se encontró el recurso solicitado | No aplica |
| `CONFLICT`         | Número duplicado o período ya registrado para el socio | No se pudo completar la operación por un conflicto | No aplica |
| `INTERNAL_ERROR`   | Fallo de Storage, base de datos o compensación | Error inesperado. Inténtalo de nuevo | No aplica |

Las Server Actions no devuelven códigos HTTP. `fieldErrors` se usa únicamente con
`VALIDATION_ERROR`. Los errores técnicos se registran en el servidor sin registrar el contenido
del archivo ni exponer detalles al cliente.


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Validación por capa

Orden de registro: **sesión → `invoices.manage` → Zod → Servicio → RLS/constraints**.

- **Action:** obtiene la sesión con el cliente de Supabase del servidor; sin usuario devuelve
  `UNAUTHORIZED`. Comprueba `has_permission('invoices.manage')`; si falta el permiso devuelve
  `FORBIDDEN`.
- **Extracción:** la Action protegida valida el `File` y lee únicamente su primera página. Los datos
  se usan como sugerencias editables; no se asume que el contenido del PDF sea confiable.
- **Schema:** valida los campos, el booleano de estado de pago y el objeto `File`, incluyendo tamaño, tipo MIME y firma PDF.
  Valida el monto y normaliza el período al primer día del mes.
- **Servicio:** confirma que existe el socio, crea una ruta aleatoria sin datos personales, sube el
  archivo al bucket `invoices` y luego inserta la fila con el monto y el cliente de sesión.
- **Base de datos y Storage:** RLS permite las escrituras únicamente a quien tiene
  `invoices.manage`. Los constraints únicos garantizan el número global y el par socio-período.

No se usa `service_role` para escribir datos de negocio ni archivos: se conserva el contexto de la
sesión para que las políticas RLS sean efectivas.

## Persistencia y consistencia ante fallos

- Bucket `invoices`: privado, solo `application/pdf`, máximo `10485760` bytes.
- La ruta del objeto no incluye nombre, documento ni número de socio; `invoices.file_path` almacena
  la ruta dentro del bucket, sin prefijo `/` ni nombre del bucket.
- La secuencia de escritura es **subir archivo → insertar fila**. La fila y Storage no comparten
  una transacción.
- Si el insert devuelve un error, se elimina el archivo recién subido. Si la eliminación
  compensatoria también falla, la Action devuelve `INTERNAL_ERROR` y registra la ruta para
  conciliación; nunca devuelve éxito parcial.
- Si se pierde la respuesta del insert, el servicio consulta por la ruta aleatoria antes de decidir:
  si la fila existe devuelve éxito, si no puede confirmar el estado no elimina el archivo a ciegas y
  devuelve `INTERNAL_ERROR`.
- Los errores únicos del insert se traducen a `CONFLICT` después de intentar la compensación.
- El trigger existente audita el insert de la fila en `audit_logs`.

## Efectos secundarios

- Crea un objeto privado en Storage y una fila en `public.invoices`, incluyendo el monto.
- El estado de pago se inicia según la opción seleccionada (pendiente por defecto); el administrador puede cambiarlo desde la consulta de facturas.
- Al completar el registro, el front muestra una notificación Sonner y mantiene visibles el número,
  período, monto y socio asociados. El portal del socio también muestra el monto. Los errores de
  validación se muestran junto a sus campos y los demás errores en una alerta del formulario.
- La caché TanStack del portal del socio se actualiza en su próxima consulta/refetch; no se intenta
  invalidar la caché de otra sesión o dispositivo. La vista del socio no recibe una URL pública ni
  una URL firmada persistente.
- Las descargas continúan usando una URL firmada temporal, tras autorización RLS, como en la
  operación existente del portal.

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as createInvoiceAction
  participant Access as getInvoiceManagerClient
  participant Zod as createInvoiceSchema
  participant Service as createInvoice
  participant Storage as Supabase Storage
  participant DB as Supabase DB (sesión + RLS)
  Front->>Action: FormData
  Action->>Access: validar sesión y invoices.manage
  Access-->>Action: cliente autorizado | error
  Action-->>Front: UNAUTHORIZED | FORBIDDEN
  Action->>Zod: safeParse(FormData)
  Zod-->>Action: datos normalizados | fieldErrors
  Action-->>Front: VALIDATION_ERROR (si input inválido)
  Action->>Service: createInvoice(datos, cliente)
  Service->>DB: comprobar socio
  Service->>Storage: subir PDF
  Service->>DB: insertar factura
  alt inserción confirmada
    DB-->>Service: factura creada
    Service-->>Action: CreateInvoiceData
    Action-->>Front: ActionResult de éxito
  else inserción rechazada
    Service->>Storage: eliminar PDF subido (compensación)
    Service-->>Action: NOT_FOUND | CONFLICT | INTERNAL_ERROR
    Action-->>Front: ActionResult de error
  end
```

## Referencias de implementación existente

- Esquema de `invoices` y constraints: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Persistencia del monto: [`add_invoice_amount`](../../../supabase/migrations/20261201000000_add_invoice_amount.sql).
- Búsqueda protegida de socios: [`Contrato_searchInvoiceMembers.md`](./Contrato_searchInvoiceMembers.md) y [`search_invoice_members`](../../../supabase/migrations/20261130000000_search_invoice_members.sql).
- RLS y bucket privado: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Consulta y descarga del socio: [`Contrato_getMemberInvoices.md`](./Contrato_getMemberInvoices.md) y [`Contrato_downloadMemberInvoice.md`](./Contrato_downloadMemberInvoice.md).

## Estado

Action, schema, servicio y formulario implementados. Pendiente validar el flujo de extremo a extremo
con Supabase y confirmar que el entorno de despliegue admita cargas multipart de 10 MiB.
