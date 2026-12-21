# Grupos en formación

## Purpose

Incorporar al directorio y al padrón grupos que ya funcionan en un distrito pero todavía no recibieron un número oficial, sin perder sus datos cuando sean reconocidos.

## ADDED Requirements

### Requirement: Crear un grupo en formación
Sólo Administración diocesana o el administrador elevado SHALL poder crear un grupo en formación con nombre y distrito abierto. El grupo MUST nacer abierto, vacío y sin número oficial. El directorio y la ficha de grupo SHALL identificarlo como «En formación» en vez de mostrar un número ficticio.

#### Scenario: Nuevo grupo sin número
- **WHEN** Administración crea un grupo en formación en un distrito abierto
- **THEN** el grupo figura en el directorio de ese distrito sin número y con la indicación «En formación»

#### Scenario: Distrito cerrado o actor sin permiso
- **WHEN** se intenta crear un grupo en formación en un distrito cerrado o sin la autorización requerida
- **THEN** el sistema rechaza la operación sin crear el grupo

### Requirement: Administrar el padrón durante la formación
Un grupo en formación abierto SHALL poder tener unidades, integrantes, jefatura, Secretaría y director. Padrón, exportación, cierre y reapertura SHALL respetar las mismas reglas y permisos que en un grupo numerado. Estar en formación MUST NOT otorgar acceso adicional.

#### Scenario: Nómina propia
- **WHEN** la jefatura de un grupo en formación consulta y exporta su nómina
- **THEN** obtiene la nómina identificada por el nombre del grupo y su condición «En formación», sin número ficticio

#### Scenario: Comisionado del distrito
- **WHEN** un comisionado intenta consultar el padrón de un grupo en formación de su distrito sólo por ser comisionado
- **THEN** no obtiene sus datos personales

### Requirement: Reconocer un grupo en formación
Sólo Administración diocesana o el administrador elevado SHALL poder reconocer un grupo en formación abierto asignándole, desde el día de la operación, un número oficial entero positivo que no use otro grupo, abierto o cerrado. La asignación SHALL quedar auditada y MUST NOT crear otro grupo o modificar sus unidades, pertenencias, cargos ni permisos emitidos.

#### Scenario: Reconocer un grupo con padrón
- **WHEN** Administración asigna el primer número oficial al grupo en formación
- **THEN** el mismo grupo figura con su número y deja de aparecer como «En formación», con sus datos y su enlace intactos

#### Scenario: Número reservado por un grupo cerrado
- **WHEN** se intenta reconocer un grupo con un número que ya usa un grupo cerrado
- **THEN** se rechaza la asignación y el grupo sigue en formación

#### Scenario: El número ya fue asignado
- **WHEN** se intenta volver a reconocer un grupo que ya tiene número
- **THEN** se rechaza la operación y el número no cambia

### Requirement: Afiliación desde el reconocimiento
Afiliación MUST NOT declarar un grupo para una fecha en la que todavía estaba en formación. Desde el día del reconocimiento SHALL aplicar las reglas ordinarias de apertura y pertenencia a la fecha declarada. Reconocer el grupo MUST NOT generar declaraciones ni cargos retroactivos.

#### Scenario: Declaración anterior al reconocimiento
- **WHEN** se intenta declarar un padrón al 1 de abril y el grupo fue reconocido el 10 de abril
- **THEN** ese grupo queda fuera de la declaración del 1 de abril

#### Scenario: Declaración desde el reconocimiento
- **WHEN** se ejecuta la primera declaración elegible desde el reconocimiento de un grupo abierto
- **THEN** su padrón se considera con las reglas habituales y no se agregan declaraciones anteriores

### Requirement: Importar un grupo en formación desde Brújula
El importador SHALL aceptar un grupo E/F sólo si hay una correspondencia explícita entre el archivo del backup, el nombre y un distrito abierto confirmado. SHALL aplicar las mismas reglas de validación de personas del resto de la importación. MUST NOT inferir el distrito por el orden del texto, asignar un número provisorio, ni activar grupos inactivos o los que dependan de un equipo sin distrito confirmado.

#### Scenario: CSV y distrito confirmados
- **WHEN** una simulación y una importación reciben un archivo E/F con nombre y distrito confirmados
- **THEN** la simulación lo cuenta como importable y la base nueva contiene el grupo sin número y sus altas sin conflicto

#### Scenario: E/F sin destino confirmado
- **WHEN** se intenta importar un CSV E/F sin distrito confirmado o identificado como inactivo en la fuente
- **THEN** queda pendiente en el reporte y no se crea un grupo abierto para esas filas
