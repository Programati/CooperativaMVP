# Entrevista de descubrimiento — Cooperativa

> Propósito: relevar los procesos y datos reales de la cooperativa antes de convertir el MVP en
> una versión productiva. Completar las respuestas durante la reunión y validar este documento con
> la persona responsable antes de presupuestar cambios fuera del alcance inicial.

## Datos de la reunión

| Campo | Respuesta |
| --- | --- |
| Cooperativa | |
| Fecha | |
| Entrevistado/a | |
| Cargo y responsabilidad | |
| Otras personas que deben aprobar | |
| Quien usará el sistema a diario | |
| Próxima reunión / responsable de validar | |

## Objetivo y operación actual

1. ¿Qué problemas concretos necesitan resolver primero?
2. ¿Cómo registran hoy socios, usuarios y facturas? ¿Usan planillas, papel, otro sistema o una
   combinación?
3. ¿Qué tareas repetitivas quieren dejar de hacer manualmente?
4. ¿Qué errores o demoras ocurren con más frecuencia?
5. ¿Qué resultado definiría que el sistema fue útil dentro de los primeros tres meses?
6. ¿Cuántas personas lo usarán al inicio y cuántas podrían usarlo en un año?
7. ¿Hay fechas críticas (cobros, cierres, asambleas, auditorías) que condicionen el trabajo?

## Alcance actual del MVP

El MVP incluye actualmente los siguientes módulos. Para cada uno, confirmar si la operación es
correcta, qué falta y qué queda explícitamente fuera de alcance.

| Módulo | Funcionalidad actual a validar | ¿Se mantiene? | Cambios o faltantes | Prioridad |
| --- | --- | --- | --- | --- |
| Acceso | Inicio y cierre de sesión; cambio de contraseña temporal | Sí / No | | Alta / Media / Baja |
| Usuarios | Alta, consulta, edición, activación/desactivación y reemisión de contraseña temporal | Sí / No | | Alta / Media / Baja |
| Socios | Consulta de perfil y selección de socio al registrar una factura | Sí / No | | Alta / Media / Baja |
| Facturas | Registro de factura PDF, consulta, actualización de pago, eliminación y descargas autorizadas | Sí / No | | Alta / Media / Baja |
| Portal de socio | Consulta del perfil y sus propias facturas; descarga autorizada | Sí / No | | Alta / Media / Baja |

## Roles, permisos y seguridad

1. ¿Qué tipos de personas usarán el sistema? Ejemplo: administrador/a, tesorería, empleado/a,
   socio/a, auditor/a.
2. Para cada rol, ¿qué puede ver, crear, modificar, eliminar o descargar?
3. ¿Quién autoriza altas, bajas y cambios de datos de socios o usuarios?
4. ¿Un socio debe poder ver solamente sus datos y comprobantes? ¿Hay excepciones?
5. ¿Se requiere conservar un historial de quién cambió un dato, cuándo y por qué?
6. ¿Qué debe ocurrir cuando una persona deja de trabajar, un socio se da de baja o se suspende?
7. ¿Existen datos especialmente sensibles que no deban quedar visibles para todos los usuarios?
8. ¿Qué política de contraseñas, recuperación de acceso y doble factor usan o desean usar?

## Socios: datos y ciclo de vida

> La estructura actual del MVP es provisional. Solicitar un ejemplo real, anonimizado si es
> necesario, de ficha de socio, padrón o planilla que hoy utilicen.

### Datos necesarios

| Dato | ¿Es obligatorio? | Formato / ejemplo real | ¿Quién lo carga? | ¿Se puede editar? | Observaciones |
| --- | --- | --- | --- | --- | --- |
| Número de socio | | | | | |
| Nombre y apellido / razón social | | | | | |
| Documento / CUIT | | | | | |
| Fecha de alta | | | | | |
| Domicilio | | | | | |
| Teléfono | | | | | |
| Correo electrónico | | | | | |
| Estado del socio | | | | | |
| Categoría / tipo de socio | | | | | |
| Datos de contacto alternativo | | | | | |
| Otros campos requeridos | | | | | |

### Reglas y procesos

1. ¿Qué campos identifican de forma única a un socio? ¿Número, DNI, CUIT u otro?
2. ¿Qué estados puede tener un socio y qué significa cada uno? Ejemplo: activo, suspendido,
   inactivo, dado de baja, pendiente.
3. ¿Qué pasos se siguen para dar de alta, modificar o dar de baja un socio?
4. ¿Se deben conservar socios inactivos e historial de cambios? ¿Durante cuánto tiempo?
5. ¿Hay socios personas físicas y jurídicas? Si sí, ¿qué información cambia entre ambos casos?
6. ¿Necesitan importar los socios existentes desde una planilla? Adjuntar una copia de ejemplo.
7. ¿Qué listados, filtros o reportes necesitan sobre socios?

## Facturas, cuotas y comprobantes

> Solicitar al menos cinco comprobantes reales representativos, ocultando datos personales si lo
> requieren: una factura normal, una pagada, una impaga, una con formato distinto y una excepción.
> También solicitar los archivos originales en PDF, no solo capturas.

### Estructura de la factura

| Dato | ¿Está en el PDF? | Ubicación / ejemplo | ¿Debe extraerse automáticamente? | ¿Se puede corregir manualmente? | Obligatorio |
| --- | --- | --- | --- | --- | --- |
| Número de comprobante | | | | | |
| Fecha de emisión | | | | | |
| Período facturado | | | | | |
| Socio destinatario | | | | | |
| Importe total | | | | | |
| Moneda | | | | | |
| Estado de pago | | | | | |
| Fecha y medio de pago | | | | | |
| Concepto / detalle | | | | | |
| Vencimiento | | | | | |
| CAE, punto de venta u otros datos fiscales | | | | | |
| Otros | | | | | |

### Proceso de trabajo

1. ¿Quién emite la factura y con qué sistema o proveedor?
2. ¿Los PDF tienen siempre el mismo diseño? ¿Cambian según tipo de comprobante, período o emisor?
3. ¿Qué dato permite asociar con certeza una factura a un socio?
4. ¿Puede existir más de una factura para el mismo socio y período? ¿Qué casos lo justifican?
5. ¿Cuándo se considera pagada una factura y quién actualiza ese estado?
6. ¿Necesitan registrar pagos parciales, recargos, descuentos, notas de crédito o anulaciones?
7. ¿La eliminación debe ser definitiva o debe conservarse como anulada con motivo e historial?
8. ¿Quién puede descargar comprobantes y durante cuánto tiempo?
9. ¿Necesitan enviar comprobantes por correo, imprimirlos o exportar listados?
10. ¿Qué reportes necesitan? Ejemplo: deuda por socio, facturas vencidas, cobranzas mensuales.

## Automatizaciones e integraciones futuras

1. ¿Qué proceso quisieran automatizar después de los módulos actuales?
2. ¿Hay bancos, AFIP, sistemas contables, correo, WhatsApp, lectores de código o planillas con los
   que deba conectarse el sistema?
3. ¿Necesitan importar o exportar Excel/CSV/PDF? Adjuntar ejemplos reales.
4. ¿Necesitan recordatorios de vencimiento, avisos de deuda o notificaciones internas?
5. ¿Qué información deben recibir la comisión directiva, tesorería o contabilidad?

## Migración, calidad y validación

1. ¿De dónde provendrán los datos iniciales y quién será responsable de validarlos?
2. ¿Hay datos duplicados, incompletos o con formatos distintos que debamos contemplar?
3. ¿Qué datos históricos deben migrarse y cuáles pueden quedar fuera?
4. ¿Quién aprobará que una pantalla o flujo está terminado?
5. ¿Cómo se probará antes de usarlo con datos reales?
6. ¿Qué capacitación, instructivo o acompañamiento necesita el equipo?

## Condiciones de alcance y presupuesto inicial

> Este apartado sirve para confirmar expectativas. Debe validarse por escrito antes de iniciar una
> etapa posterior. No reemplaza una propuesta comercial o contrato formal si las partes requieren
> uno.

### Alcance incluido en el valor informado

- Valor informado para el MVP: **ARS 150.000**.
- El valor contempla las funcionalidades de los módulos actuales descritos en este documento, una
  vez que sean confirmadas durante el relevamiento.
- Se mantiene el mismo valor si las correcciones se limitan a completar campos de datos, reglas de
  validación, comprobaciones o ajustes del flujo de trabajo de esos módulos actuales.
- Ejemplos: agregar datos necesarios a la ficha de socio, validar formatos, ajustar cómo se marca
  un pago o adaptar la lectura de los formatos de factura que correspondan al proceso ya relevado.

### Cambios que requieren una nueva cotización

Requieren definir alcance, plazo y precio por separado:

- Módulos nuevos o procesos no contemplados actualmente.
- Integraciones con sistemas externos, bancos, AFIP, correo, WhatsApp o plataformas contables.
- Reportes nuevos, importaciones o migraciones de datos que excedan el relevamiento inicial.
- Automatizaciones adicionales, notificaciones masivas, nuevas clases de usuarios o permisos con
  comportamiento distinto.
- Requerimientos especiales de disponibilidad, auditoría, soporte, capacitación o seguridad.

### Infraestructura incluida y límites

- La primera versión se prevé alojar usando los planes gratuitos vigentes de **Vercel** (aplicación)
  y **Supabase** (base de datos, autenticación y archivos), para reducir el costo inicial de la
  cooperativa.
- Estos servicios pueden tener límites de uso, almacenamiento, transferencia, disponibilidad o
  políticas que cambien con el tiempo. No incluyen una garantía de nivel de servicio propia ni
  reemplazan un plan de respaldo o soporte contratado.
- Si el uso, los archivos, la cantidad de usuarios o las necesidades operativas superan esos límites,
  puede ser necesario contratar planes pagos. Esos cargos de terceros no están incluidos en el valor
  de desarrollo, salvo acuerdo escrito.
- El MVP puede funcionar inicialmente con las URLs provistas por la plataforma. Un dominio propio,
  hosting pago, correo corporativo, mantenimiento administrado, backups adicionales o soporte con
  tiempos de respuesta comprometidos se cotizan por separado.

### Decisiones comerciales pendientes

| Tema | Definición acordada |
| --- | --- |
| Vigencia de este valor | |
| Forma y calendario de pago | |
| Responsable de contratar y pagar servicios externos | |
| Titularidad de las cuentas de Vercel, Supabase y dominio | |
| Responsable de aportar datos y validar el sistema | |
| Fecha estimada de entrega | |
| Soporte posterior a la entrega | |

## Cierre de la entrevista

- [ ] Se recibieron ejemplos de ficha/padrón de socios.
- [ ] Se recibieron PDFs de factura representativos y se identificaron formatos distintos.
- [ ] Se validaron roles, permisos y responsables.
- [ ] Se separaron ajustes dentro del alcance de posibles módulos nuevos.
- [ ] Se confirmaron infraestructura, costos de terceros y titularidad de las cuentas.
- [ ] Se acordaron próximos pasos, responsable y fecha de validación.

## Próximos pasos

| Acción | Responsable | Fecha | Estado |
| --- | --- | --- | --- |
| Consolidar respuestas y actualizar la historia de usuario | | | Pendiente |
| Definir cambios dentro del MVP | | | Pendiente |
| Preparar cotización de módulos adicionales, si aplica | | | Pendiente |
| Validar alcance y presupuesto por escrito | | | Pendiente |
