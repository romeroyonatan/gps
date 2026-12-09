# Spec Delta

## ADDED Requirements

### Requirement: Permiso de un grupo para un evento compartido
El grupo que avisó que va SHALL poder tramitar su permiso vinculado al evento sin volver a cargar los datos comunes. Al emitir, el permiso SHALL conservar los datos vigentes del evento y distinguir al responsable general del dirigente que va a cargo de la delegación; SHALL requerir las mismas tres firmas que una salida propia.

#### Scenario: Dos responsables en el PDF
- **WHEN** el grupo emite un permiso para un evento con responsable general y elige a uno de sus dirigentes participantes como responsable de la delegación
- **THEN** el PDF muestra por separado a ambos responsables y los datos comunes cargados por el organizador

#### Scenario: Firma de un permiso para evento diocesano
- **WHEN** el grupo emite un permiso para un encuentro diocesano
- **THEN** lo firman su jefe de grupo, su director y el comisionado de su propio distrito; no se suma una firma diocesana

### Requirement: Acta de modificación de un permiso firmado
El grupo SHALL poder registrar incorporaciones a la nómina y cambios de lugar o recorrido que correspondan a su permiso firmado. El acta SHALL identificar el cambio, quién lo emitió y cuándo. El sistema SHALL generar su PDF imprimible y aplicar el cambio al emitir, sin firma ni aprobación adicional. Un archivo subido MUST NOT contar como acta.

#### Scenario: Incorporación de una persona a una delegación
- **WHEN** el grupo registra y emite un acta para sumar a una persona elegible de su padrón a un permiso firmado
- **THEN** el PDF del acta identifica la incorporación y la persona aparece en la nómina vigente de ese permiso

#### Scenario: Incorporación inválida
- **WHEN** el grupo intenta sumar a alguien que no cumple las reglas de elegibilidad del permiso o que ya está en su nómina vigente
- **THEN** el sistema rechaza el acta y deja la nómina vigente sin cambios

#### Scenario: Cambio de recorrido de una salida propia
- **WHEN** el grupo emite un acta por un cambio de recorrido de su salida firmada
- **THEN** el PDF del acta indica el recorrido anterior y el nuevo, y el nuevo figura como vigente

#### Scenario: Datos comunes de un evento compartido
- **WHEN** un grupo quiere registrar para todos un cambio de sede del evento desde su permiso
- **THEN** el sistema no lo permite: el cambio común corresponde al organizador

#### Scenario: Adjunto común
- **WHEN** el grupo adjunta un PDF externo a su permiso firmado
- **THEN** el archivo queda como adjunto común y no modifica la nómina ni los demás datos vigentes

### Requirement: Consulta del original y los datos vigentes
El sistema SHALL mostrar por separado el permiso original firmado, el historial de actas y los datos vigentes. En un permiso de evento, el historial SHALL dar acceso a las actas comunes vinculadas. Emitir un acta MUST NOT modificar el permiso original, su PDF ni sus firmas. Un acta emitida MUST NOT poder editarse ni quitarse como un adjunto común.

#### Scenario: Consultar la nómina después de varias actas
- **WHEN** el grupo consulta un permiso firmado después de dos actas válidas que agregan participantes distintos
- **THEN** la nómina vigente muestra a las personas originales y las incorporaciones, y la nómina firmada sigue disponible tal como se emitió

#### Scenario: Acta de sede posterior a la emisión
- **WHEN** un grupo consulta su permiso después de que el organizador emitió un acta común de mudanza
- **THEN** ve la sede vigente y puede descargar el acta común y el PDF original con sus firmas intactas
