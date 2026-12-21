## Purpose

El pase de una persona de un grupo a otro: una solicitud que pide un grupo y acepta el otro,
y que al aceptarse mueve la pertenencia sin perder la historia.

## ADDED Requirements

### Requirement: Pedir un pase
La jefatura o la Secretaría de un grupo SHALL poder pedir el pase de una persona entre su grupo
y otro grupo abierto, en cualquiera de las dos direcciones. Para traer a alguien SHALL
identificarlo por documento; para enviar, SHALL elegirlo de su nómina. La persona MUST tener
pertenencia vigente en el grupo de origen.

#### Scenario: El destino pide
- **WHEN** la Secretaría del grupo 7 busca el DNI de un scout del grupo 42 y pide su pase a la Tropa scout "San Martín"
- **THEN** queda una solicitud pendiente del grupo 42 al 7, iniciada por el 7

#### Scenario: El origen pide
- **WHEN** la jefatura del grupo 42 pide el pase de un scout de su nómina al grupo 7
- **THEN** queda una solicitud pendiente, sin unidad elegida

#### Scenario: Primera jefatura ya pertenece a otro grupo
- **WHEN** Administración pone en marcha un grupo sin jefatura e ingresa el documento de una persona con pertenencia vigente en otro grupo
- **THEN** no se crea una ficha duplicada y se ofrece iniciar una solicitud de pase hacia el grupo nuevo; sólo el grupo de origen puede aceptarla o rechazarla
- **AND** después de la aceptación, Administración puede completar la puesta en marcha designando a esa misma persona

#### Scenario: Sin grupo
- **WHEN** se pide el pase de alguien sin pertenencia vigente
- **THEN** el sistema rechaza la solicitud: corresponde reincorporarlo

#### Scenario: Mismo grupo
- **WHEN** se pide el pase de alguien a su propio grupo
- **THEN** el sistema rechaza la solicitud

#### Scenario: Sin función
- **WHEN** un dirigente que no es jefatura ni Secretaría pide un pase
- **THEN** el sistema deniega la operación

### Requirement: La unidad la elige el destino
La unidad de destino SHALL elegirla el grupo de destino, entre sus unidades abiertas: al
pedir, si inicia él, o al aceptar, si inicia el origen. Una persona adherente MUST NOT llevar
unidad. La categoría de la persona MUST conservarse.

#### Scenario: Aceptar eligiendo
- **WHEN** el grupo 7 acepta una solicitud que inició el grupo 42
- **THEN** tiene que elegir la unidad antes de confirmar

#### Scenario: Adherente
- **WHEN** se pide el pase de un adherente
- **THEN** no se elige unidad y llega como adherente

#### Scenario: Dirigente
- **WHEN** se acepta el pase de un dirigente a la Manada
- **THEN** llega a la Manada como dirigente

### Requirement: Aceptar hace el pase
La jefatura o la Secretaría del grupo que no inició SHALL poder aceptar. Al aceptar, en una
sola operación MUST terminar la víspera la pertenencia de origen, con sus cargos de grupo y
su Secretaría, y MUST empezar ese día la pertenencia en el destino. La persona MUST ser la
misma, con toda su historia.

#### Scenario: Pase
- **WHEN** el grupo 42 acepta el pase de su scout al grupo 7
- **THEN** desde ese día figura en la nómina del 7 y no en la del 42, y una consulta del 42 a una fecha anterior la muestra

#### Scenario: Cargos del origen
- **WHEN** se acepta el pase de un dirigente que era jefe de rama e integraba Secretaría en el origen
- **THEN** pierde los dos en el origen, siguen en su historial, y llega al destino sin cargos

#### Scenario: Acceso
- **WHEN** se acepta el pase de una dirigente
- **THEN** en su pedido siguiente tiene el acceso de dirigente del destino y ya no el del origen

#### Scenario: Quien inició no acepta
- **WHEN** el grupo que inició la solicitud intenta aceptarla
- **THEN** el sistema deniega la operación

### Requirement: Cancelar y rechazar
El grupo que inició SHALL poder cancelar una solicitud pendiente, y el otro grupo SHALL poder
rechazarla. Ninguna de las dos MUST cambiar la pertenencia ni los cargos de la persona.

#### Scenario: Cancelación
- **WHEN** el grupo 7 cancela el pase que había pedido
- **THEN** la solicitud queda cancelada y el scout sigue en el 42

#### Scenario: Rechazo
- **WHEN** el grupo 42 rechaza el pase que pidió el 7
- **THEN** la solicitud queda rechazada y el 7 recibe un aviso

### Requirement: Vencimiento
Una solicitud pendiente SHALL vencer a los 30 días de creada. Una solicitud vencida MUST NOT
poder aceptarse.

#### Scenario: Vencida
- **WHEN** se intenta aceptar una solicitud creada hace 31 días
- **THEN** el sistema rechaza la aceptación y la solicitud figura vencida

### Requirement: Solicitud desactualizada
Al aceptar, si la persona ya no tiene pertenencia vigente en el grupo de origen o el grupo de
destino está cerrado, la solicitud MUST quedar sin efecto y no hacer el pase. Si sólo la
unidad elegida está cerrada, la aceptación MUST rechazarse hasta que el destino elija otra.

#### Scenario: Se fue antes
- **WHEN** se acepta el pase de alguien que el origen dio de baja después de la solicitud
- **THEN** la solicitud queda sin efecto

#### Scenario: Unidad cerrada
- **WHEN** el origen acepta y la unidad que eligió el destino ya cerró
- **THEN** la aceptación se rechaza y el destino puede elegir otra unidad en la misma solicitud

### Requirement: Gana la primera aceptada
Una persona MAY tener varias solicitudes pendientes. Al aceptarse una, las demás MUST quedar
rechazadas automáticamente, y sus grupos SHALL recibir un aviso que no dice a qué grupo pasó
la persona. Dos aceptaciones simultáneas MUST NOT concretarse las dos.

#### Scenario: Dos grupos la piden
- **WHEN** los grupos 7 y 9 piden el pase de la misma persona y el origen acepta la del 7
- **THEN** la del 9 queda rechazada y el 9 recibe un aviso de que la persona ya cambió de grupo, sin decir cuál

### Requirement: Avisos del pase
Una solicitud pendiente SHALL ser una acción para la jefatura y la Secretaría del grupo que no
la inició, con su vencimiento como fecha límite. Al aceptarse, rechazarse, cancelarse o
quedar sin efecto, esa acción SHALL quedar resuelta. La aceptación y el rechazo SHALL ser
informativos para el grupo que la inició.

#### Scenario: Llega una solicitud
- **WHEN** el grupo 7 pide un pase al 42
- **THEN** la jefatura y la Secretaría del 42 tienen una acción pendiente que vence en 30 días

#### Scenario: Aceptación
- **WHEN** el 42 acepta
- **THEN** su acción queda resuelta y el 7 recibe un informativo

### Requirement: El cierre del grupo cancela sus solicitudes
Cuando se cierra un grupo, sus solicitudes pendientes, como origen o como destino, MUST quedar
canceladas.

#### Scenario: Cierre del destino
- **WHEN** se cierra un grupo que había pedido un pase
- **THEN** la solicitud queda cancelada y el otro grupo ya no tiene la acción pendiente

### Requirement: Lo que ve cada grupo
Mientras la solicitud está pendiente, el grupo de destino MUST ver de la persona sólo su
nombre, su apellido y su grupo actual. Al concretarse el pase SHALL verla como a cualquier
persona de su grupo.

#### Scenario: Antes de aceptar
- **WHEN** el destino abre una solicitud pendiente
- **THEN** ve nombre, apellido y grupo de origen, sin documento, domicilio ni teléfono
