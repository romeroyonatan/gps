## ADDED Requirements

### Requirement: El cierre del grupo revoca invitaciones pendientes
Cuando el cierre de un grupo termina la pertenencia de una persona y la deja sin ninguna
función vigente, sus invitaciones de activación y de recuperación pendientes MUST quedar
revocadas. Las de quien conserva otra función, como un equipo diocesano, MUST NOT revocarse.

#### Scenario: Invitación sin usar
- **WHEN** se cierra el grupo de un dirigente que tenía una invitación de activación sin usar
- **THEN** la invitación queda revocada y el enlace ya no sirve

#### Scenario: Integrante de un equipo diocesano
- **WHEN** se cierra el grupo de una persona que integra Tesorería diocesana y tiene una invitación pendiente
- **THEN** la invitación sigue vigente

## MODIFIED Requirements

### Requirement: Emisión limitada por ámbito
El sistema MUST autorizar la emisión de invitaciones según la función vigente del emisor y el ámbito de la persona destinataria.

#### Scenario: Invitación de grupo autorizada
- **WHEN** un jefe o integrante de Secretaría invita a una persona que pertenece a su mismo grupo
- **THEN** el sistema crea la invitación

#### Scenario: Invitación diocesana autorizada
- **WHEN** el jefe scout diocesano o un integrante de Administración diocesana invita a una persona para una función diocesana
- **THEN** el sistema crea la invitación

#### Scenario: Invitación de la primera jefatura
- **WHEN** un integrante de Administración diocesana invita a la persona que designó como primera jefatura de un grupo
- **THEN** el sistema crea la invitación

#### Scenario: Invitación fuera del ámbito
- **WHEN** una autoridad intenta invitar a una persona fuera de su ámbito
- **THEN** el sistema rechaza la operación

#### Scenario: Invitación administrativa
- **WHEN** el administrador con elevación vigente invita a cualquier persona existente
- **THEN** el sistema crea la invitación sin restricción de ámbito
