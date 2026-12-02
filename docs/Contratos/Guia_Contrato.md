# Guía de contratos de Actions

Escribe un contrato por Action antes de implementar o modificarla. Usa la
[plantilla de contrato](./Contrato_template.md) como estructura, consulta el
[ejemplo de contrato](./Ejemplo_Categoria.md) para ver una ficha completa y mantén los códigos de
error alineados con el [contrato de errores](./Contrato_errors.md).

### Paso a paso

1. Copiar `docs/Contratos/Contrato_template.md` a `docs/Contratos/<modulo>/Contrato_<actionName>.md`.
2. Completar tabla de archivos y permiso
3. Completar "Uso desde el front": qué importa el front (Action, `ActionResult`, tipo de `data`), de qué ruta y para qué, con una frase de por qué
4. Definir Input (campos, tipo, reglas, requerido) con ejemplo JSON
5. Definir Éxito: `data`, `message` y ejemplo JSON
6. Definir Errores: `code`, cuándo, `message`, HTTP y ejemplo JSON
7. Listar Efectos secundarios (`revalidatePath`, Storage)
8. Dibujar Flujo (Mermaid)
9. Agregar la Action a la tabla resumen de `docs/Contratos/<modulo>/Contrato_<modulo>.md`.
10. Escribir el código: `<actionName>.schema.ts`, `<actionName>.service.ts`, `<actionName>.action.ts` (y Route Handler si aplica)

### Reglas

- [ ] Input de la ficha refleja el schema Zod; si difieren, manda el schema
- [ ] Salida siempre `ActionResult<T>`: `{ ok: true, data, message }` | `{ ok: false, error: { code, message, fieldErrors? } }`
- [ ] `ErrorCode`: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`
- [ ] `ErrorCode` definido en `src/core/types/action-result.ts` y documentado en
      `docs/Contratos/Contrato_errors.md`
- [ ] Errores de la ficha usan solo esos `code`
- [ ] Códigos HTTP solo en Route Handlers: 400, 401, 403, 404, 409, 500 según `ErrorCode`
- [ ] Un `docs/Contratos/<modulo>/Contrato_<modulo>.md` por módulo con entidad y tabla resumen de Actions
- [ ] "Uso desde el front" lista solo lo que el front importa (Action y tipos); schemas y Servicios son del back y no se importan en componentes cliente
- [ ] El tipo de `data` en "Uso desde el front" coincide con el de "Éxito" y con el diagrama de Flujo
- [ ] Si una migración cambia constraints o reglas de datos, la ficha se actualiza en el mismo cambio (sección Reglas de negocio y Validación por capa)

### Estructura

- [ ] `docs/Contratos/`: `Guia_Contrato.md`, `Contrato_errors.md`, `Contrato_template.md`,
      `Ejemplo_Categoria.md` y `<modulo>/Contrato_<modulo>.md`.
