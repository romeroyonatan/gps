# Spec Delta

## ADDED Requirements

### Requirement: Organización de eventos por ámbito
La creación de eventos y la emisión de actas comunes SHALL corresponder al comisionado u otra autoridad habilitada del distrito del evento, o a la Jefatura Scout Diocesana y Administración diocesana para eventos diocesanos. Ver la ficha del evento MUST NOT conceder acceso a la nómina, el permiso ni los archivos privados de otros grupos.

#### Scenario: Comisionado de otro distrito
- **WHEN** un comisionado intenta emitir un acta común para un evento de otro distrito
- **THEN** el sistema deniega la operación

#### Scenario: Organización diocesana ve el estado, no el padrón
- **WHEN** Administración diocesana consulta las participaciones de un evento de diócesis sin otra función sobre esos grupos
- **THEN** ve los grupos y si avisaron o tienen permiso firmado, pero no obtiene sus nóminas ni sus permisos

### Requirement: Gestión de la participación y del acta propia
Jefatura y Secretaría SHALL poder registrar el aviso de participación, preparar el permiso y emitir actas propias únicamente para su grupo. Las firmas del permiso SHALL conservar las reglas vigentes de Salidas. Ver un permiso para firmarlo MUST NOT conceder permiso para emitir actas de ese grupo.

#### Scenario: Jefatura que actúa sobre otro grupo
- **WHEN** una jefa intenta avisar que va o emitir un acta propia en nombre de otro grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Un firmante no administra el permiso
- **WHEN** un comisionado con acceso por su función de firma intenta incorporar a alguien mediante un acta propia de ese grupo
- **THEN** puede consultar lo que está autorizado a firmar, pero no puede emitir el acta por el grupo

### Requirement: Descarga de actas con el mismo alcance que la consulta
El sistema SHALL autorizar la descarga del acta común a quien pueda consultar el evento o un permiso vinculado. La lectura y descarga de un acta propia y de la nómina vigente SHALL respetar la autorización del permiso. Solicitar el PDF directamente MUST NOT ampliar el acceso.

#### Scenario: Grupo participante descarga un acta común
- **WHEN** una integrante de Secretaría consulta el permiso de su grupo y descarga el acta común vinculada
- **THEN** obtiene el PDF común sin recibir los datos privados de los demás grupos

#### Scenario: Descarga directa de un acta privada ajena
- **WHEN** alguien sin acceso al permiso solicita directamente el PDF de su acta propia
- **THEN** el sistema deniega la descarga
