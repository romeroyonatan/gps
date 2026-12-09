## ADDED Requirements

### Requirement: Aviso a los firmantes
Al emitirse un permiso, el sistema SHALL avisar a cada uno de los tres firmantes requeridos con
una acción cuya fecha límite es la fecha de inicio de la salida. La acción SHALL quedar
resuelta cuando se registra esa firma, en la app o en papel, o cuando se anula el permiso.
Que un firmante no tenga usuario MUST NOT impedir firmar en papel.

#### Scenario: Emisión
- **WHEN** se emite un permiso con salida el sábado
- **THEN** la jefatura y la dirección del grupo, y el comisionado del distrito del permiso, reciben una acción con límite el sábado

#### Scenario: Firma en papel
- **WHEN** la Secretaría registra en papel la firma del director
- **THEN** la acción del director queda resuelta

#### Scenario: Director sin usuario
- **WHEN** el director del grupo no tiene usuario
- **THEN** su acción no le llega a nadie y su firma se puede registrar en papel igual

### Requirement: La firma vence con la salida
Una firma pendiente SHALL poder registrarse hasta el final del día de inicio de la salida. A
partir del día siguiente MUST rechazarse, en la app o en papel, porque una salida no se
realiza sin todas sus firmas.

#### Scenario: El mismo día
- **WHEN** el comisionado firma el mismo día de la salida
- **THEN** la firma se registra

#### Scenario: Después de la salida
- **WHEN** se intenta registrar una firma el día siguiente al inicio de la salida
- **THEN** el sistema la rechaza
