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

## Sección del front

Formulario en **Administración → Facturas → Registrar factura**. Envía los campos mediante
`FormData`; el archivo no se convierte a base64 ni se guarda en el navegador.

| Import                 | Ruta | Para qué |
| ---------------------- | ---- | -------- |
| `createInvoiceAction`  | `src/actions/invoices/createInvoice.action.ts` | Registra la factura y su PDF |
| `extractInvoicePdfAction` | `src/actions/invoices/extractInvoicePdf.action.ts` | Extrae datos del PDF para completar el formulario |
| `useInvoiceMemberSearch` | `src/features/admin/invoices/queries.ts` | Busca socios y reutiliza resultados por sesión y término |
| `ActionResult<T>`      | `src/core/types/action-result.ts` | Tipa éxito o error (`code`, `fieldErrors`) |
| `CreateInvoiceData`    | `src/core/types/invoices/createInvoice.types.ts` | Datos públicos del resultado exitoso |

La respuesta no incluye `file_path`, contenido del archivo ni una URL firmada. La descarga sigue
usando el flujo protegido del portal del socio; el administrador consulta y descarga desde
[`Contrato_consultar_factura.md`](./Contrato_consultar_factura.md).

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

Se admiten socios activos e inactivos; no se limita el período a meses pasados.
El estado se elige con un interruptor, que inicia como pendiente; puede modificarse después desde
**Consultar facturas**.

## Extracción de datos del PDF

Al seleccionar un PDF, la acción protegida `extractInvoicePdfAction` lee el texto de su primera
página y busca el modelo ordenado:

```text
Socio N°: S-0001
Documento: 38784197
Factura: TEST-2026-0001-01
Periodo: 2026-01
Monto: $ 10889.78
```

Los valores encontrados completan número de factura, período y monto. Socio y documento se
contrastan con la búsqueda autorizada existente; solo se preselecciona el socio si ambos coinciden.
Si el formato no coincide, el PDF es una imagen o no se encuentra el socio, se informa el motivo y
se permite completar/revisar los campos manualmente. El administrador debe revisar los datos antes
de registrar la factura. La extracción no sustituye la validación del esquema, autorización o
constraints de la base de datos.

La extracción usa el primer folio y requiere texto seleccionable. Los PDF escaneados como imagen
necesitarían OCR, que no forma parte de este flujo.

El monto se persiste como `numeric(12,2)`. Las facturas históricas quedan con `amount = NULL` porque
no se puede inferir su importe sin volver a procesar sus PDF; la nueva Action siempre exige un monto
positivo.

El límite de la Server Action debe configurarse por encima de 10 MiB para incluir el overhead de
`multipart/form-data` (por ejemplo, `experimental.serverActions.bodySizeLimit: "11mb"` en
`next.config.ts`). El límite del host de despliegue también debe admitir esa carga.

El número de factura es único en toda la cooperativa, y solo puede existir una factura por socio y
período. La base de datos es la autoridad final ante envíos simultáneos.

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
  participant Extract as extractInvoicePdfAction
  participant Search as searchInvoiceMembersAction
  participant Action as createInvoiceAction
  participant Zod as Schema Zod
  participant Service
  participant Storage as Supabase Storage privado
  participant DB as Supabase DB (sesión + RLS)
  Front->>Extract: FormData(file), al seleccionar PDF
  Extract->>DB: validar sesión y has_permission('invoices.manage')
  Extract->>Extract: validar PDF y extraer texto
  Extract-->>Front: memberNumber, documentNumber, invoiceNumber, period, amount
  Front->>Search: searchInvoiceMembersAction(memberNumber)
  Search->>DB: search_invoice_members()
  DB-->>Search: socios candidatos
  Search-->>Front: coincidencias autorizadas
  Front->>Action: FormData(memberId, invoiceNumber, amount, isPaid, period, file)
  Action->>Action: validar sesión
  Action->>DB: has_permission('invoices.manage')
  alt sin sesión o sin permiso
    Action-->>Front: UNAUTHORIZED | FORBIDDEN
  else autorizado
    Action->>Zod: createInvoiceSchema.safeParse(FormData)
    Zod-->>Action: datos normalizados | fieldErrors
    alt input inválido
      Action-->>Front: ActionResult<VALIDATION_ERROR>
    else input válido
      Action->>Service: createInvoice(datos)
      Service->>DB: comprobar socio existente
      Service->>Storage: subir PDF con nombre aleatorio
      Storage-->>Service: objeto creado
      Service->>DB: insertar factura (RLS + constraints)
      alt insert confirmado
        DB-->>Service: invoiceId y amount
        Service-->>Action: CreateInvoiceData
        Action-->>Front: ActionResult de éxito
      else insert rechazado
        DB-->>Service: NOT_FOUND | CONFLICT | INTERNAL_ERROR
        Service->>Storage: eliminar objeto subido (compensación)
        Storage-->>Service: eliminado | error de compensación
        Service-->>Action: ActionResult de error
        Action-->>Front: NOT_FOUND | CONFLICT | INTERNAL_ERROR
      end
    end
  end
```

## Referencias de implementación existente

- Esquema de `invoices` y constraints: [`tables_and_constraints`](../../../supabase/migrations/20261126031431_tables_and_constraints.sql).
- Persistencia del monto: [`add_invoice_amount`](../../../supabase/migrations/20261201000000_add_invoice_amount.sql).
- Búsqueda protegida de socios: [`search_invoice_members`](../../../supabase/migrations/20261130000000_search_invoice_members.sql).
- RLS y bucket privado: [`rls_policies`](../../../supabase/migrations/20261126031439_rls_policies.sql).
- Auditoría: [`triggers`](../../../supabase/migrations/20261126031436_triggers.sql).
- Consulta y descarga del socio: [`getMemberInvoices`](../../../src/core/services/member/getMemberInvoices.service.ts) y [`downloadMemberInvoiceAction`](../../../src/actions/invoices/downloadMemberInvoice.action.ts), que devuelve un enlace firmado y no redirige la transición de Next.js.

## Estado

Extracción, Action, schema, servicio y formulario implementados. Pendiente aplicar la migración del
monto y validación de extremo a extremo con Supabase y el entorno de despliegue.
