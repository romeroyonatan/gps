# eventos-compartidos Specification

## Purpose

Convocar a varios grupos a un evento distrital o diocesano con datos comunes, distinguir quién avisó que va de quién ya tiene el permiso firmado y registrar una sola vez los cambios que afectan a todos.

## Requirements

### Requirement: Convocatoria distrital o diocesana
El sistema SHALL permitir a la autoridad organizadora crear un evento de distrito o diócesis con nombre, lugar, dirección, fechas, teléfono y responsable general. Los grupos del ámbito SHALL poder consultar los datos comunes sin copiar ni editar la ficha del evento.

#### Scenario: Evento de distrito
- **WHEN** una comisionada crea un encuentro de su distrito
- **THEN** los grupos de ese distrito pueden ver la ficha y los de otro distrito no la reciben por su función de grupo

#### Scenario: Evento de diócesis
- **WHEN** Administración diocesana crea un encuentro diocesano
- **THEN** los grupos de la diócesis pueden ver la misma ficha, con el teléfono y el responsable que cargó Administración

### Requirement: Aviso de participación por grupo
El sistema SHALL permitir a cada grupo avisar que va al evento y SHALL mostrar a la organización el aviso por separado del permiso firmado. El aviso MUST NOT exigir una nómina completa ni equivaler a una autorización. Un grupo MUST NOT tener más de una participación en el mismo evento.

#### Scenario: Aviso antes de las firmas
- **WHEN** un grupo avisa que va y no tiene todavía las tres firmas
- **THEN** la organización ve que el grupo avisó y que no tiene permiso firmado

#### Scenario: Permiso que completa las firmas
- **WHEN** se registra la tercera firma del permiso vinculado a la participación
- **THEN** la organización ve que ese grupo tiene permiso firmado

#### Scenario: Se anula el permiso
- **WHEN** se anula un permiso firmado y el grupo no retira su aviso
- **THEN** la organización sigue viendo el aviso, pero no muestra al grupo como si tuviera permiso firmado

### Requirement: Acta común del evento
El organizador SHALL poder emitir una sola acta por cambio común de lugar o recorrido del evento, con los valores anteriores y nuevos, quién la emitió y cuándo. El sistema SHALL generar su PDF e incorporarla a los datos vigentes del evento al emitirla, sin firma ni aprobación adicional. El acta MUST NOT reescribir permisos emitidos ni modificar nóminas de grupo.

#### Scenario: Cambio de sede con dos grupos
- **WHEN** el organizador emite un acta de mudanza para un evento con dos permisos firmados
- **THEN** el evento muestra la nueva sede y ambos permisos dan acceso al mismo PDF del acta, sin alterar sus PDF originales ni sus firmas

#### Scenario: Otro grupo emite después de la mudanza
- **WHEN** un grupo emite su permiso después del acta de cambio de sede
- **THEN** su permiso se emite con la sede vigente y el historial del evento conserva el acta

#### Scenario: Corrección de un acta común
- **WHEN** el organizador emite otra acta para corregir un cambio de recorrido
- **THEN** la nueva acta determina el recorrido vigente y las dos actas permanecen consultables
