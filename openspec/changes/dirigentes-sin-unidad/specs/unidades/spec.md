# Dirigentes sin unidad

## MODIFIED Requirements

### Requirement: La persona pertenece a una unidad
Una pertenencia de categoría beneficiario SHALL indicar una unidad abierta del grupo. Una pertenencia de categoría activo SHALL admitir una unidad abierta del grupo o quedar sin unidad. La rama SHALL derivarse de la unidad cuando exista. Una pertenencia de categoría adherente MUST NOT indicar unidad. Quién va a qué unidad lo deciden los dirigentes: el sistema MAY proponer una unidad a partir de la edad de la persona, pero MUST NOT rechazar una unidad a partir de datos de la persona.

#### Scenario: Alta en una unidad
- **WHEN** se da de alta a un beneficiario en la Tropa scout "Santa Juana"
- **THEN** su pertenencia queda en esa unidad y su rama es Scouts

#### Scenario: Beneficiario sin unidad
- **WHEN** se da de alta a un beneficiario sin indicar unidad
- **THEN** el sistema rechaza la operación

#### Scenario: Adherente con unidad
- **WHEN** se da de alta a un adherente indicando una unidad
- **THEN** el sistema rechaza la operación

#### Scenario: Unidad de otro grupo
- **WHEN** se da de alta a una persona en una unidad que no es del grupo al que ingresa
- **THEN** el sistema rechaza la operación

#### Scenario: Cualquiera en cualquier unidad
- **WHEN** se da de alta a una persona en una unidad masculina y en otra ocasión en una femenina
- **THEN** el sistema acepta las dos sin objetar nada sobre la persona

#### Scenario: Edad fuera del rango de la rama
- **WHEN** se da de alta a un beneficiario de 12 años en la Manada
- **THEN** el sistema acepta la operación

#### Scenario: Alta de un dirigente del grupo sin unidad
- **WHEN** se da de alta a una persona de categoría activo y se elige «Sin unidad»
- **THEN** figura como dirigente en la nómina y en su ficha, sin adscripción a unidad o rama ni cambio en los permisos de su categoría y sus cargos

### Requirement: Un dirigente cambia de unidad
La jefatura y la Secretaría del grupo SHALL poder asignar, cambiar o quitar la unidad a una persona de categoría activo de su grupo a partir de una fecha. Si se elige una unidad, MUST ser una unidad abierta del grupo. El cambio MUST cerrar la pertenencia vigente el día anterior a esa fecha y abrir una nueva con la asignación elegida desde esa fecha, en una sola operación, para que cualquier consulta a una fecha pasada vea la unidad de ese día. La fecha MUST NOT ser futura y MUST ser posterior al comienzo de la pertenencia vigente. Las personas de otra categoría MUST NOT cambiar de unidad por esta vía: el pase de los beneficiarios es una ceremonia.

#### Scenario: Pase de la Manada a la Tropa
- **WHEN** la jefa del grupo pasa a un dirigente de la Manada a la Tropa scout desde hoy
- **THEN** la nómina lo muestra en la Tropa y su pertenencia anterior queda cerrada ayer

#### Scenario: Consulta al pasado
- **WHEN** después del pase se consultan los miembros del grupo a una fecha anterior
- **THEN** el dirigente aparece en la Manada

#### Scenario: Cargos y equipos intactos
- **WHEN** cambia de unidad un dirigente que es jefe de rama e integra Secretaría
- **THEN** conserva el cargo y el equipo

#### Scenario: Beneficiario
- **WHEN** se intenta cambiar de unidad a un beneficiario
- **THEN** el sistema rechaza la operación

#### Scenario: Misma unidad
- **WHEN** se elige la unidad en la que ya está
- **THEN** el sistema rechaza la operación

#### Scenario: Fecha futura
- **WHEN** se indica una fecha posterior a hoy
- **THEN** el sistema rechaza la operación

#### Scenario: Fecha anterior a la pertenencia vigente
- **WHEN** se indica una fecha igual o anterior al comienzo de la pertenencia vigente
- **THEN** el sistema rechaza la operación

#### Scenario: Unidad cerrada o de otro grupo
- **WHEN** se elige una unidad cerrada o de otro grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Quitar la unidad a un dirigente
- **WHEN** Secretaría elige «Sin unidad» con una fecha válida para un dirigente de la Manada
- **THEN** lo sigue mostrando el padrón como dirigente, conserva sus cargos y consta que estuvo en la Manada hasta la víspera

#### Scenario: Asignar una unidad después
- **WHEN** la jefatura asigna una unidad abierta a quien figuraba como dirigente sin unidad
- **THEN** la persona aparece en esa unidad sin perder el tramo anterior ni cambiar de grupo o categoría

## ADDED Requirements

### Requirement: Importar dirigentes sin rama desde Brújula
La importación de una fila de alta `Activo` con rama `Ninguna` SHALL conservar la categoría y no asignar unidad, si cumple las demás reglas de importación. Una indicación `Todas las Ramas` MUST quedar en revisión, sin crear ni elegir una unidad por inferencia.

#### Scenario: Activo sin rama
- **WHEN** se genera una base a partir de un alta válida de categoría Activo con rama Ninguna
- **THEN** consta como dirigente sin unidad en el grupo de origen

#### Scenario: Todas las Ramas
- **WHEN** la fila indica Todas las Ramas
- **THEN** queda pendiente de confirmar y el importador no le asigna unidad
