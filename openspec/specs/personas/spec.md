# personas

## Purpose

Ver y corregir los datos personales de una persona del padrón de un grupo: documento,
nombres, apellidos, fecha de nacimiento, domicilio y teléfono de contacto.

## Requirements

### Requirement: Ver a una persona del grupo
El sistema SHALL mostrar, para una persona con pertenencia vigente a un grupo, sus datos
personales —incluido el nombre de su responsable, si está cargado—, su categoría, su unidad y
la fecha desde la que está en ella, y sus cargos y equipos vigentes. Sólo SHALL poder verla
quien puede ver el padrón de ese grupo.

#### Scenario: Jefatura mira a una persona
- **WHEN** la jefa del grupo abre a una persona desde la nómina
- **THEN** ve su documento, su fecha de nacimiento con la edad, su domicilio, su teléfono, su responsable, su unidad, sus cargos y sus equipos

#### Scenario: Adherente
- **WHEN** se abre a un adherente
- **THEN** la pertenencia no muestra unidad

#### Scenario: Comisionado
- **WHEN** el comisionado del distrito intenta ver a una persona de un grupo de su distrito
- **THEN** el sistema no la devuelve

#### Scenario: Sin responsable
- **WHEN** se abre a una persona sin responsable cargado
- **THEN** la ficha lo muestra como no cargado, sin marcarlo como error

### Requirement: Corregir los datos personales
La jefatura y la Secretaría del grupo SHALL poder corregir los datos personales de una
persona de su grupo, documento y responsable incluidos. Los datos corregidos MUST cumplir las
mismas reglas que en el alta; el responsable es opcional. Un tipo y número de documento que
ya tiene otra persona MUST rechazarse. Corregir los datos MUST NOT cambiar la pertenencia,
los cargos ni los equipos.

#### Scenario: DNI mal tipeado
- **WHEN** la Secretaría corrige el número de DNI de una persona por uno que nadie tiene
- **THEN** la persona queda con el número nuevo y conserva su pertenencia y sus cargos

#### Scenario: Documento de otra persona
- **WHEN** se corrige el documento de una persona por el tipo y número de otra
- **THEN** el sistema rechaza la operación y dice que ya hay una persona con ese documento

#### Scenario: Mismo documento
- **WHEN** se corrige el domicilio de una persona sin tocar su documento
- **THEN** la operación se acepta

#### Scenario: Datos inválidos
- **WHEN** se deja vacío el apellido o se pone una fecha de nacimiento futura
- **THEN** el sistema rechaza la operación indicando el campo

#### Scenario: Persona de otro grupo
- **WHEN** la jefa de un grupo intenta corregir a una persona de otro grupo
- **THEN** el sistema deniega la operación

#### Scenario: Cargar el responsable
- **WHEN** la Secretaría carga el nombre de la madre de un lobato
- **THEN** la ficha lo muestra y la auditoría guarda el cambio

#### Scenario: Responsable vacío
- **WHEN** se guarda la ficha con el responsable vacío
- **THEN** la operación se acepta
