# Design

## Context

Ver [proposal.md](proposal.md) para el alcance. Salidas ya maneja el expediente, la fotografía al emitir y las tres firmas. Sus firmas se anclan al PDF emitido; el módulo también verifica una huella del contenido canónico. Archivos guarda los PDF y Auditoría registra escrituras en la misma transacción que el cambio de negocio.

## Goals / Non-Goals

- Mantener una fuente para los datos vigentes sin reescribir ninguna evidencia firmada.
- Reutilizar emisión, firmas, descargas y auditoría sin dependencias nuevas ni una segunda máquina de estados para permisos.
- No incorporar aprobación de actas, firma de actas ni edición retroactiva de documentos.

## Decisions

### Evento, participación y permiso dentro de Salidas

Mantener las tres entidades en `packages/salidas`. Un evento tiene ámbito distrital o diocesano y datos base; una participación es única por evento y grupo; un permiso puede vincularse a una participación. La participación conserva el aviso y referencia el permiso en trámite o firmado. Derivar el estado de la documentación del permiso vigente, no copiarlo al aviso. Anular no elimina el aviso ni el expediente histórico; preparar un reemplazo usa el circuito existente.

Un módulo separado exigiría coordinar emisión, autorización y referencias en los dos sentidos. La separación funcional en specs no necesita esa frontera en el código.

### Fotografía de emisión y lectura vigente por separado

En un borrador vinculado, los datos comunes se leen del evento; la selección de unidades, participantes y responsable de delegación sigue siendo del grupo. Al emitir, congelar los datos comunes vigentes, el responsable general y la referencia a la última acta común incluida en esa fotografía. El PDF y su verificación siempre leen la fotografía, no el evento en vivo. Extender el contenido canónico solo en los casos nuevos que lo necesitan, preservando la serialización histórica de los permisos existentes.

Mostrar en el detalle del permiso una sección de datos vigentes y otra para el original firmado y las actas. No interpolar los datos nuevos en el PDF original al descargarlo. Las actas comunes anteriores a la fotografía pueden verse como historia del evento, pero no se aplican otra vez sobre lo ya incorporado.

### Actas como registros inmutables, no adjuntos

Registrar cada acta contra un evento o un permiso, con autor, fecha, cambios tipados y PDF generado por el servidor. Para cambios de lugar o recorrido, conservar los valores anterior y nuevo; para incorporaciones, conservar la fotografía de las personas agregadas y validar contra el padrón elegible y la nómina vigente. En un evento compartido, los datos de sede y recorrido comunes pertenecen al organizador; el recorrido propio de un grupo, si lo registra, debe distinguirse del común.

Proyectar el estado vigente en orden estable a partir de la base y las actas, sin persistir una segunda nómina editable ni copiar el acta común por grupo. Reutilizar Archivos para guardar el PDF, pero publicar el acta únicamente cuando su registro y su auditoría se hayan confirmado. No incorporar un motor genérico de historial: el acta es el registro de negocio que se lee e imprime.

### Reusar las reglas de acceso sin ampliar el alcance

Separar las políticas de organización, gestión del grupo y firma. Para organizar, usar los cargos y equipos vigentes del ámbito; el comisionado es el cargo distrital que se deriva hoy, sin crear un mecanismo nuevo de asignación de autoridades. La consulta del organizador devuelve el estado por grupo sin incluir permisos o nóminas que no pueda consultar por un rol independiente. Reusar el mismo control de alcance para GraphQL y la descarga de actas.

## Risks / Trade-offs

- **Dos emisiones en paralelo** → Revalidar al confirmar que la base sigue siendo la utilizada para generar el PDF, que el permiso admite el acta y que no se incorporó ya a la misma persona. Si hay un conflicto, no publicar el acta ni dejar un archivo descargable; limpiar el archivo de la emisión fallida.
- **Cambiar el evento durante la emisión de un permiso** → Verificar la revisión del evento usada por el PDF al confirmar la emisión. Así no sale un permiso nuevo con una sede anterior a un acta común ya vigente.
- **Filtrar información por error al agregar roles al módulo** → Revisar también las consultas históricas de Salidas, los candidatos y las rutas de descarga. La habilitación para entrar al módulo no implica acceso a esos datos.
- **Confundir el aviso con permiso firmado, o la nómina vigente con la firmada** → Mostrar ambos estados y etiquetar las dos nóminas por separado en web angosta y mobile.

## Migration Plan

Agregar datos de eventos, participaciones y actas mediante migraciones aditivas en Salidas. Las referencias nuevas son opcionales para permisos existentes; no convertir adjuntos viejos en actas ni recalcular PDF, hashes o firmas. Probar la migración sobre una base con permisos firmados y verificar sus descargas y firmas antes y después. Si se retira la versión, conservar las tablas y archivos nuevos para no perder actas emitidas; una versión anterior no mostrará esa información.
