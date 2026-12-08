# Tasks

## 1. Convocatoria y participación

- [x] 1.1 Agregar en Salidas las migraciones aditivas para eventos, participaciones y vínculo opcional del permiso. Probar la migración desde una base con permisos firmados y verificar que sus PDF y firmas sigan disponibles.
- [x] 1.2 Implementar creación y listado de eventos, aviso de participación y consulta de grupos con aviso y permiso firmado. Probar alcance distrital y diocesano, unicidad del aviso y que el organizador no reciba permisos ni nóminas ajenas por ese rol. Auditar las escrituras en su transacción.
- [x] 1.3 Vincular el circuito de borrador, emisión, firma, anulación y reemplazo a la participación. Probar el PDF con ambos responsables y los datos comunes, la transición con la tercera firma, la anulación sin perder el aviso y la verificación del contenido histórico sin cambios.

## 2. Actas y datos vigentes

- [x] 2.1 Implementar el registro inmutable de actas propias y comunes, con PDF generado, auditoría transaccional y proyección de datos vigentes. Probar incorporaciones sucesivas, duplicados, personas no elegibles y un recorrido modificado, sin cambios en el original firmado.
- [x] 2.2 Vincular las actas comunes con los permisos del evento y capturar la revisión vigente en cada emisión. Probar una mudanza con dos grupos, un permiso emitido después del cambio y una emisión concurrente con un acta.
- [x] 2.3 Exponer operaciones y descargas con autorización por ámbito; registrar las mutaciones nuevas en `ACCIONES_AUDITADAS`. Probar descarga autorizada, rechazo fuera de alcance y que un archivo subido como adjunto no pueda convertirse en acta. Regenerar `schema.gql` y los tipos de `@gps/api` y comprobar el inventario de auditoría.

## 3. Web y móvil

- [x] 3.1 Agregar la vista de eventos y la gestión de participaciones, con acciones según el rol. Verificar en móvil y web a 375 px que se distinga el aviso del permiso firmado y que el grupo pueda elegir participantes y responsable sin volver a cargar los datos comunes.
- [x] 3.2 Agregar emisión y descarga de actas, historial y vista de datos vigentes, usando el flujo de archivos autenticado. Verificar en ambas interfaces que se distingan nómina original y vigente y que el PDF generado pueda abrirse para imprimir.

## 4. Integración

- [x] 4.1 Ejecutar `bun run check` y recorrer en demo un evento con dos grupos: aviso, permiso, tres firmas, un acta de sede compartida y un acta de incorporación privada. Verificar que el mismo PDF común esté disponible para ambos grupos y que solo el grupo correspondiente vea cambiar su nómina vigente.
