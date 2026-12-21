# Salidas durante una licencia

## ADDED Requirements

### Requirement: Elegibilidad de participantes en licencia
Una persona en licencia a la fecha de inicio de la salida MUST NOT incorporarse a su nómina por selección de unidad, selección individual o acta. Si ya figura en un borrador y no es elegible al emitir, el sistema MUST rechazar la emisión e indicar que debe revisarse la nómina. Una licencia posterior MUST NOT modificar la fotografía ni el PDF ya emitidos.

#### Scenario: Elegir una unidad con una persona en licencia
- **WHEN** se agrega a la salida una unidad que tiene una persona en licencia a la fecha de inicio
- **THEN** la selección no suma a esa persona y tampoco se la puede agregar manualmente

#### Scenario: Licencia después de elegir participantes
- **WHEN** se intenta emitir un borrador cuya nómina incluye a alguien en licencia para la fecha de la salida
- **THEN** el permiso sigue en borrador y se pide revisar la nómina antes de emitir

#### Scenario: Acta de incorporación
- **WHEN** se intenta sumar por acta a una persona en licencia a la fecha de inicio
- **THEN** el sistema rechaza la incorporación sin cambiar el permiso

#### Scenario: Licencia posterior al permiso emitido
- **WHEN** alguien entra en licencia después de que se emitió su permiso
- **THEN** la licencia no cambia retroactivamente el PDF, la nómina emitida ni sus firmas

### Requirement: Ejercicio de un cargo firmante durante la licencia
El titular de un cargo de grupo en licencia el día del registro MUST NOT figurar como firmante habilitado ni recibir una firma nueva atribuida a ese cargo, en la app o al registrar papel. Si no hay otro titular habilitado, la firma SHALL quedar pendiente. Las firmas que ya se registraron MUST conservarse.

#### Scenario: Director en licencia
- **WHEN** se intenta registrar la firma de un director en licencia, aunque se haya adjuntado un escaneo
- **THEN** la firma no se registra a nombre de ese director y el permiso sigue pendiente de la firma requerida

#### Scenario: Firma anterior a la licencia
- **WHEN** entra en licencia una jefa que ya había firmado el permiso
- **THEN** se conserva su firma y el cargo no vuelve a figurar pendiente

#### Scenario: Fin de la licencia con cargo vigente
- **WHEN** la jefatura vuelve de la licencia y sigue siendo titular del cargo requerido
- **THEN** puede registrar una firma nueva según el circuito habitual
