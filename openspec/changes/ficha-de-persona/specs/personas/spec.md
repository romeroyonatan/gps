## ADDED Requirements

### Requirement: Buscar personas
El sistema SHALL permitir buscar personas por nombre, apellido o número de documento entre
las que tienen pertenencia vigente en los grupos cuyo padrón puede ver quien busca. La
búsqueda MUST ignorar mayúsculas, acentos y los puntos del documento, y MUST NOT devolver a
nadie que quien busca no pueda ver.

#### Scenario: Por apellido
- **WHEN** la jefa de un grupo busca "nunez"
- **THEN** encuentra a "Núñez" de su grupo

#### Scenario: Por documento con puntos
- **WHEN** busca "30.123.456"
- **THEN** encuentra a la persona con DNI 30123456 de su grupo

#### Scenario: Otro grupo
- **WHEN** busca el apellido de alguien que está en otro grupo
- **THEN** no lo encuentra

#### Scenario: Dos grupos
- **WHEN** una persona que integra la Secretaría de dos grupos busca un apellido
- **THEN** encuentra coincidencias de los dos, cada una con su grupo

#### Scenario: Comisionado
- **WHEN** el comisionado de un distrito busca un apellido
- **THEN** no encuentra a nadie, porque no ve el padrón de los grupos

### Requirement: Historia de una persona
La ficha SHALL mostrar la historia completa de la persona: cada pertenencia con su grupo, su
unidad, su categoría y sus fechas; cada cargo con su ámbito y sus fechas; y cada equipo con
sus fechas. SHALL ordenarse de lo más nuevo a lo más viejo y SHALL marcar las pertenencias
anuladas y los cargos o equipos revocados. La SHALL ver quien puede ver hoy a la persona.

#### Scenario: Cambio de rama
- **WHEN** se abre la ficha de un scout que pasó de la Manada a la Tropa
- **THEN** la historia muestra la Manada con sus fechas y la Tropa desde el día del pase

#### Scenario: Grupo anterior
- **WHEN** la jefatura abre la ficha de alguien que vino de otro grupo
- **THEN** ve las pertenencias, los cargos y los equipos que tuvo en el grupo anterior, con su nombre

#### Scenario: Unidad cerrada
- **WHEN** la historia tiene una pertenencia en una unidad que después se cerró
- **THEN** la muestra con el nombre de esa unidad

#### Scenario: Alta anulada
- **WHEN** la persona tuvo un alta anulada el mismo día
- **THEN** la historia la muestra marcada como anulada

#### Scenario: Sin acceso
- **WHEN** el antiguo grupo de una persona intenta ver su ficha después del pase
- **THEN** el sistema no la devuelve
