# Instrucciones del proyecto

## Next.js

Este proyecto usa una versión de Next.js con cambios incompatibles con convenciones anteriores.
Antes de modificar código Next.js, consulta la guía pertinente en
`node_modules/next/dist/docs/`, resolviendo la ruta desde este repositorio. Sigue sus avisos de
deprecación y contrasta la solución con las mejores prácticas vigentes en la documentación oficial
de Next.js (`https://nextjs.org/docs`); no uses APIs ni técnicas obsoletas si la documentación
actual ofrece una alternativa compatible. El bloque administrado por `next dev` se genera desde
`node_modules/next/dist/server/lib/generate-agent-files.js`; no lo elimines del diff porque se
volverá a generar.

## Stack y arquitectura

- Antes de agregar dependencias, elegir una tecnología o cambiar la arquitectura, consulta el
  [stack tecnológico](docs/STACK.md) y mantén el alcance simple del MVP.

## Base de datos y Supabase

- Antes de crear o modificar migraciones, funciones, triggers, permisos, datos iniciales, tipos de
  base de datos o ejecutar comandos de Supabase CLI, sigue la [guía de Supabase CLI y base de datos](docs/supabase-cli.md).
- Revisa el destino y previsualiza cambios remotos antes de aplicarlos; trabaja primero en una base
  local o de desarrollo.

## Interfaz

- Para trabajo de frontend, lee y sigue la [skill local de shadcn](.agents/skills/shadcn/SKILL.md).
- Respeta `components.json` e inspecciona los componentes existentes antes de agregar o modificar
  componentes.
- En formularios GET interactivos que actualizan los parámetros de búsqueda de la página actual,
  usa navegación cliente. Prefiere `Form` de `next/form` con `action` de tipo string; no pases
  `method`, porque reemplaza el comportamiento de navegación cliente.
- Mantén la URL como fuente de verdad para filtros compartibles o persistentes. Valida parámetros,
  autorización y datos protegidos en el servidor.
- Muestra feedback de espera con `useFormStatus` y los patrones Spinner/Button del proyecto, y usa un
  fallback apropiado para resultados renderizados en servidor.
- Usa `next/link` para enlaces y reserva `useRouter` para navegación programática.
- Presenta errores de validación junto al campo con el patrón `Field` (`data-invalid` y
  `aria-invalid`). Los errores generales van en un mensaje visible del formulario, no en un toast.
- Usa Sonner para confirmaciones breves de acciones exitosas; deja los detalles importantes visibles
  en la página y evita duplicarlos en un toast.
- Al navegar fuera de un formulario, limpia errores con `useLayoutEffect` de limpieza o con
  `useResetFormStateOnNavigation`. Conserva borradores salvo que el flujo requiera reiniciarlos y
  limpia datos sensibles cuando corresponda.

## Documentación funcional

Usa las guías y plantillas del área correspondiente antes de crear o modificar documentación:

### Contratos de Actions

- Sigue la [Guía de contratos](docs/Contratos/Guia_Contrato.md). La guía enlaza la plantilla, el
  ejemplo y el contrato de errores.

### Historias de usuario

- Usa la [Plantilla de historias de usuario](docs/Historias_de_usuarios/HU_template.md) como
  estructura para nuevas historias y para revisar historias existentes.
