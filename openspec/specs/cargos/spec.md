# cargos

## Purpose

Los cargos que ocupan las personas, con su ámbito —grupo, distrito o diócesis— y su
período, y la consulta de quién ocupaba un cargo un día dado.

## Requirements

### Requirement: Cargos con ámbito
Cada tipo de cargo SHALL pertenecer a un único ámbito. Los cargos de grupo son jefe de
grupo, subjefe de grupo, jefe de rama, capellán y director; comisionado de distrito es de
distrito; jefe scout diocesano es de diócesis. Un cargo de grupo SHALL apuntar a un grupo
abierto, uno de distrito a un distrito abierto, y uno de diócesis a ninguna entidad, porque
hay una sola diócesis por instancia. El alta de una persona y su detalle SHALL ofrecer y
aceptar sólo cargos de grupo, porque apuntan al grupo de la persona.

#### Scenario: Asignar un comisionado
- **WHEN** se asigna a una persona el cargo de comisionado de un distrito abierto
- **THEN** el cargo queda registrado con ámbito distrito y ese distrito

#### Scenario: Ámbito incorrecto
- **WHEN** se asigna el cargo de comisionado de distrito apuntando a un grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Jefe scout diocesano
- **WHEN** se asigna a una persona el cargo de jefe scout diocesano
- **THEN** el cargo queda registrado con ámbito diócesis y sin entidad

#### Scenario: Alta con un cargo que no es de grupo
- **WHEN** se da de alta a una persona con el cargo de comisionado de distrito
- **THEN** el sistema rechaza el alta

#### Scenario: Cargo con fin de mandato desde el detalle
- **WHEN** la jefa del grupo le asigna a una persona el cargo de subjefe con fecha de fin
- **THEN** el cargo queda registrado desde hoy hasta esa fecha, con ámbito el grupo

### Requirement: Quién ocupaba un cargo
El sistema SHALL responder, para un tipo de cargo, una entidad de su ámbito y una fecha,
qué personas ocupaban ese cargo ese día, incluyendo las dos puntas del período.

#### Scenario: Cargo ocupado
- **WHEN** se consulta el director de un grupo en una fecha dentro del período de su cargo
- **THEN** se devuelve esa persona

#### Scenario: Último día del período
- **WHEN** se consulta en la fecha exacta del `hasta` del cargo
- **THEN** la persona todavía se devuelve

#### Scenario: Vacante
- **WHEN** se consulta un cargo que nadie ocupaba ese día
- **THEN** se devuelve una lista vacía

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
