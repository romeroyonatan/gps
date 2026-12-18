# Licencias de pertenencia

## Purpose

Registrar una pausa temporal de una pertenencia a un grupo sin dar de baja a la persona ni perder su unidad, sus cargos o su historia.

## ADDED Requirements

### Requirement: Registrar y levantar una licencia del grupo
La jefatura y Secretaría del grupo, o el administrador elevado, SHALL poder registrar y levantar la licencia de una pertenencia vigente a ese grupo. Ambos cambios SHALL regir desde el día en que se realizan y quedar auditados con actor, persona, grupo y fecha. El sistema MUST NOT admitir dos licencias simultáneas para la misma pertenencia al grupo.

#### Scenario: Registrar una licencia
- **WHEN** Secretaría pone en licencia a un integrante vigente de su grupo
- **THEN** la pausa rige desde ese día y los datos de la pertenencia no se modifican

#### Scenario: Levantar la licencia
- **WHEN** la jefatura levanta una licencia vigente
- **THEN** el último día cubierto es la víspera y la persona vuelve a estar disponible ese mismo día

#### Scenario: Alta y levantamiento el mismo día
- **WHEN** una licencia se registra y se levanta el mismo día
- **THEN** queda auditada sin suspender a la persona en las consultas por fecha

#### Scenario: Acción fuera de ámbito
- **WHEN** la jefatura intenta iniciar o levantar una licencia de otro grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Licencia duplicada
- **WHEN** se intenta registrar una licencia que ya está vigente para esa persona y grupo
- **THEN** el sistema rechaza la segunda sin modificar la existente

### Requirement: Una licencia no es una baja
Mientras su pertenencia siga vigente, la persona SHALL figurar en el padrón autorizado con la indicación «En licencia». La licencia MUST NOT cerrar la pertenencia, quitar su categoría o unidad ni revocar sus cargos o integración a Secretaría. Un cambio de unidad o categoría dentro del grupo MUST NOT levantar la licencia por sí solo.

#### Scenario: Consultar una ficha en licencia
- **WHEN** la jefatura consulta la nómina o la ficha de la persona
- **THEN** ve «En licencia» junto con los datos de la pertenencia, sin que se muestre como baja

#### Scenario: Cambio de unidad durante la licencia
- **WHEN** se cambia la unidad de un dirigente en licencia sin cambiarlo de grupo
- **THEN** la licencia sigue vigente y el padrón muestra la nueva unidad

### Requirement: La licencia termina al salir del grupo
Una baja, pase efectivo a otro grupo o cierre del grupo SHALL terminar la licencia abierta desde la fecha en que deja de regir la pertenencia. MUST NOT trasladarla a otro grupo ni reactivarla al reincorporar a la persona.

#### Scenario: Baja y regreso posterior
- **WHEN** se da de baja a alguien en licencia y más tarde se lo reincorpora
- **THEN** la licencia anterior queda en el historial y la nueva pertenencia no nace en licencia

### Requirement: Excluir licencias de una declaración de afiliación
Afiliación MUST NOT contar a la persona en la declaración de su grupo si tenía licencia a la fecha declarada. Esto se aplica al barrido y a la declaración por grupo. Una licencia MUST NOT reescribir declaraciones ni cargos ya generados.

#### Scenario: Corte durante una licencia
- **WHEN** se declara para una fecha cubierta por la licencia, aunque ya se haya levantado al ejecutar la declaración
- **THEN** la persona no integra el padrón declarado para ese corte

#### Scenario: Corte desde el regreso
- **WHEN** se declara para una fecha a partir del día en que se levantó la licencia y la pertenencia sigue vigente
- **THEN** se le aplican las reglas de afiliación sin la exclusión por licencia

### Requirement: Importar una licencia observada en Brújula
El importador SHALL admitir `En Licencia` en un grupo de destino confirmado sólo si la ficha y la pertenencia cumplen las demás reglas de validación. SHALL registrar la pertenencia y la licencia a partir de la fecha del backup, como observación de esa fecha. MUST NOT afirmar cuándo comenzó realmente la licencia ni habilitar un grupo dudoso para ubicarla.

#### Scenario: Licencia en una pertenencia verificable
- **WHEN** se importa una fila válida en licencia de un grupo con destino confirmado
- **THEN** consta en el padrón en licencia desde el corte del backup, sin fecha de comienzo histórica inferida

#### Scenario: Licencia con grupo o identidad en conflicto
- **WHEN** la fila en licencia no tiene grupo de destino o el documento entra en conflicto con otra fila
- **THEN** la fila queda en revisión y no crea una pertenencia en la base
