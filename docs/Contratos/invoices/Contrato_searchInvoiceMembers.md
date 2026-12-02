# searchInvoiceMembers — Buscar socios para una factura

| Campo      | Valor |
| ---------- | ----- |
| Módulo     | [`Contrato_invoices.md`](./Contrato_invoices.md) |
| Action     | `src/actions/invoices/searchInvoiceMembers.action.ts` (`searchInvoiceMembersAction`) |
| Schema     | `src/core/schemas/invoices/searchInvoiceMembers.schema.ts` |
| Servicio   | `src/core/services/invoices/searchInvoiceMembers.service.ts` |
| RPC        | `public.search_invoice_members(text)` |
| Permiso    | `invoices.manage` |
| Transporte | Server Action; no existe un Route Handler equivalente |

## Propósito

Busca socios para el selector de la pantalla de registro de facturas. No devuelve todas las cuentas
ni carga la tabla completa de socios al abrir la página.

## Uso desde el front

`useInvoiceMemberSearch` en `src/features/admin/invoices/queries.ts` consume esta Action y entrega resultados al formulario. `create-invoice-form.tsx` importa el hook y `InvoiceMemberSearchResult`.

| Import | Ruta | Para qué |
| ------ | ---- | -------- |
| `searchInvoiceMembersAction` | `src/actions/invoices/searchInvoiceMembers.action.ts` | Busca socios al consultar el hook |
| `InvoiceMemberSearchResult` | `src/core/types/invoices/searchInvoiceMembers.types.ts` | Tipo de las coincidencias del formulario |

## Input

La Action recibe un string `search`:

```json
"S-00"
```

| Regla | Resultado |
| ----- | --------- |
| Se recortan espacios externos | Se busca con el término normalizado |
| Menos de 2 caracteres | `VALIDATION_ERROR` |
| Más de 100 caracteres | `VALIDATION_ERROR` |

La búsqueda parcial, sin distinguir mayúsculas, se aplica a número de socio, documento, nombre y
apellido. Se permiten socios activos e inactivos y se devuelven como máximo 20 coincidencias,
ordenadas por número de socio.

## Éxito

`ActionResult<InvoiceMemberSearchResult[]>`, con estos campos limitados:

```ts
type InvoiceMemberSearchResult = {
  memberId: string;
  memberNumber: string;
  documentNumber: string;
  name: string;
  lastName: string;
  isActive: boolean;
};
```

La respuesta no incluye correo, teléfono, dirección, perfil completo ni información de facturas.

```json
{
  "ok": true,
  "data": [{ "memberId": "uuid", "memberNumber": "S-0001", "documentNumber": "30111222", "name": "Ana", "lastName": "Pérez", "isActive": true }],
  "message": "Socios consultados"
}
```

## Errores

| code | Cuándo |
| ---- | ------ |
| `UNAUTHORIZED` | No hay sesión activa |
| `FORBIDDEN` | La sesión no tiene `invoices.manage`, o el permiso se revoca antes de ejecutar la RPC |
| `VALIDATION_ERROR` | El término no cumple las reglas; incluye `fieldErrors` |
| `INTERNAL_ERROR` | Fallo al validar el permiso o ejecutar la búsqueda |


```json
{ "ok": false, "error": { "code": "INTERNAL_ERROR", "message": "Error inesperado. Inténtalo de nuevo" } }
```
## Efectos secundarios

Solo lectura; no modifica filas ni archivos. Las consultas que no están en caché ejecutan la RPC protegida.

## Autorización y privacidad

Orden: **sesión → Zod → RPC protegida**. La validación del permiso ocurre dentro de la RPC antes
de consultar los datos.

- La Action valida el token de sesión con `auth.getUser()`.
- La RPC verifica `invoices.manage` con `auth.uid()` en cada llamada. La función de permiso también
  exige perfil activo y que no exista un cambio de contraseña pendiente.
- La RPC usa `SECURITY DEFINER` y un `search_path` fijo para consultar perfiles sin ampliar las
  políticas RLS generales. Solo devuelve identificador, nombre, apellido, número y documento del
  socio necesario para elegir el destinatario.
- La ejecución se concede a `authenticated`; se revoca a `PUBLIC` y `anon`.
- Los índices trigram respaldan las búsquedas parciales en los campos consultados.
- Cada búsqueda que no esté en caché requiere una llamada de autenticación y una sola consulta SQL
  a la RPC; no se hace una consulta separada para cargar la lista ni para comprobar el permiso.

## Caché del formulario

`useInvoiceMemberSearch` usa una clave por `viewerId` y término normalizado. Aplica debounce de
300 ms, `staleTime` de 5 minutos y `gcTime` de 30 minutos. Las búsquedas repetidas con una clave
vigente se sirven de TanStack Query; las claves no presentes o caducadas llaman a la Action.
El caché se limpia en los flujos de inicio y cierre de sesión existentes.

## Referencias

- HU: [`HU_registrar_factura.md`](../../Historias_de_usuarios/facturas/HU_registrar_factura.md).
- RPC, permisos e índices: [`search_invoice_members`](../../../supabase/migrations/20261130000000_search_invoice_members.sql).
- Formulario: [`create-invoice-form.tsx`](../../../src/features/admin/components/create-invoice-form.tsx).

## Flujo

```mermaid
sequenceDiagram
  participant Front
  participant Action as searchInvoiceMembersAction
  participant Auth as Supabase Auth
  participant Zod as searchInvoiceMembersSchema
  participant RPC as search_invoice_members
  participant DB as Supabase
  Front->>Action: search
  Action->>Auth: auth.getUser()
  Auth-->>Action: usuario | UNAUTHORIZED | error
  Action->>Zod: safeParse(search)
  Zod-->>Action: término normalizado | fieldErrors
  Action-->>Front: VALIDATION_ERROR
  Action->>RPC: término
  RPC->>DB: validar invoices.manage y buscar coincidencias
  DB-->>RPC: hasta 20 socios | error
  RPC-->>Action: resultados
  Action-->>Front: ActionResult<InvoiceMemberSearchResult[]>
```
