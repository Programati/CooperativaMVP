# <actionName> — <Título>

| Campo           | Valor                                                |
| --------------- | ---------------------------------------------------- |
| Action          | `src/actions/<modulo>/<actionName>.action.ts`        |
| Schema          | `src/core/schemas/<modulo>/<actionName>.schema.ts`   |
| Servicio        | `src/core/services/<modulo>/<actionName>.service.ts` |
| Permiso         |                                                      |
| Equivalente API | `<MÉTODO> /api/... → <status>`                       |

## Uso desde el front

| Import               | Ruta                                          | Para qué                                                                                     |
| -------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `<actionName>Action` | `src/actions/<modulo>/<actionName>.action.ts` |                                                                                              |
| `ActionResult<T>`    | `src/core/types/action-result.ts`             | Tipa la respuesta; se discrimina por `ok` para leer `data` o `error` (`code`, `fieldErrors`) |
| `<Tipo>`             | `src/core/types/<modulo>/<tipo>.types.ts`     | Tipo de `data` en el caso de éxito                                                           |

**Por qué solo esto:** el front consume la Action y los tipos de su resultado. El schema Zod y el
Servicio son del back y no se importan en componentes cliente.

```tsx
const result = await < actionName > Action(input)

if (!result.ok) {
  // result.error.code, result.error.message, result.error.fieldErrors?
  return
}

// result.data: <Tipo>
```

## Input

| Campo | Tipo | Reglas | Requerido |
| ----- | ---- | ------ | --------- |
|       |      |        |           |

```json
{}
```

## Éxito

`ActionResult<T>`

```json
{ "ok": true, "data": {}, "message": "" }
```

## Errores

| code | Cuándo | message | HTTP (API) |
| ---- | ------ | ------- | ---------- |
|      |        |         |            |

```json
{ "ok": false, "error": { "code": "", "message": "" } }
```

## Efectos secundarios

-

## Flujo

Para Actions que reciben input, muestra Zod como una capa explícita entre Action y Servicio:
`safeParse(input)` y su resultado (`data` o `fieldErrors`). En Actions autenticadas, representa
primero la sesión y el permiso; en Actions públicas, Zod va antes del Servicio. Los errores del
Servicio vuelven a la Action y la Action devuelve `ActionResult` al Front; no dibujes al Servicio
respondiendo al Front directamente. Si la operación no recibe input, omite la lifeline de Zod.

```mermaid
sequenceDiagram
  participant Front
  participant Action
  participant Zod as Schema Zod
  participant Service
  Front->>Action: <actionName>Action(input)
  Action->>Zod: <schema>.safeParse(input)
  Zod-->>Action: parsedInput | fieldErrors
  alt input inválido
    Action-->>Front: ActionResult<VALIDATION_ERROR>
  else input válido
    Action->>Service: <actionName>(parsedInput)
    Service-->>Action: data | error
    Action-->>Front: ActionResult<T>
  end
```
