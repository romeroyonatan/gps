## ADDED Requirements

### Requirement: Los cargos de grupo exigen pertenecer al grupo
Un cargo de grupo SHALL requerir que la persona tenga pertenencia vigente en ese grupo, de
cualquier categoría. Cuando la pertenencia termina, sus cargos de ese grupo MUST terminar el
mismo día, conservando el historial. Cambiar de categoría o de unidad dentro del grupo MUST
NOT terminarlos.

#### Scenario: Adherente con cargo
- **WHEN** se le asigna el cargo de director a un adherente del grupo
- **THEN** el cargo queda registrado

#### Scenario: Cierre del grupo
- **WHEN** se cierra el grupo de una persona que es jefa de grupo
- **THEN** su cargo termina el mismo día que su pertenencia y sigue en el historial

#### Scenario: Persona de otro grupo
- **WHEN** se asigna un cargo de grupo a una persona sin pertenencia vigente en ese grupo
- **THEN** el sistema rechaza la operación

### Requirement: El comisionado termina con su distrito
Cuando se cierra un distrito, el cargo de comisionado de ese distrito MUST terminar la
víspera del cierre, conservando el historial.

#### Scenario: Cierre del distrito
- **WHEN** se cierra el distrito del que una persona es comisionada
- **THEN** deja de serlo desde ese día y el cargo sigue en el historial
