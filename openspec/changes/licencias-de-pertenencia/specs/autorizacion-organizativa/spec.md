# Autorización durante una licencia

## MODIFIED Requirements

### Requirement: Acceso derivado de hechos vigentes
El sistema MUST derivar los roles y ámbitos efectivos en cada request a partir de cargos, pertenencias a equipos y pertenencias de grupo vigentes, sin asignar permisos manuales a cada persona. Durante una licencia MUST excluir los roles derivados de la pertenencia, los cargos y Secretaría del grupo suspendido. La licencia MUST NOT remover los nombramientos, revocar la sesión ni suspender por sí sola funciones de otro ámbito.

#### Scenario: Cargo finalizado
- **WHEN** finaliza un cargo que concedía acceso
- **THEN** la persona pierde ese acceso en su siguiente request

#### Scenario: Persona con varias funciones
- **WHEN** una persona tiene varias funciones vigentes
- **THEN** el alcance efectivo reúne los ámbitos y capacidades concedidos por las funciones no suspendidas

#### Scenario: Jefatura en licencia
- **WHEN** una jefa de grupo con sesión abierta entra en licencia
- **THEN** en el siguiente pedido no puede usar sus permisos de jefatura ni de dirigente en ese grupo, aunque conserva la sesión y su nombramiento

#### Scenario: Función distrital independiente
- **WHEN** un dirigente que también es comisionado entra en licencia en su grupo
- **THEN** no ejerce los roles de ese grupo, pero conserva los permisos propios de comisionado

#### Scenario: Regreso con un cargo vencido
- **WHEN** se levanta una licencia y durante ella venció o se revocó uno de los cargos del grupo
- **THEN** sólo vuelven las funciones de grupo que sigan vigentes; no se restaura el cargo vencido o revocado

#### Scenario: No queda autoridad de grupo habilitada
- **WHEN** se necesita levantar una licencia y no queda jefatura ni Secretaría activa en el grupo
- **THEN** el administrador elevado puede levantarla sin reactivar de oficio ninguna autoridad
