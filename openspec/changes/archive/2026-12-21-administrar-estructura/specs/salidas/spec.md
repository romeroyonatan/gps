## MODIFIED Requirements

### Requirement: Firmantes
Un permiso emitido SHALL requerir exactamente tres firmas: la del jefe de grupo y la del
director del grupo del permiso, y la del comisionado del distrito al que pertenecía ese
grupo el día en que se emitió el permiso. Si después el grupo pasa a otro distrito, el
comisionado requerido MUST seguir siendo el del distrito de la emisión. Para cada firma, el
firmante SHALL ser la persona que ocupa ese cargo el día en que se firma. El sistema SHALL
guardar la fotografía de esa persona (nombres, apellidos, documento) junto con la firma. Si
el cargo no está ocupado ese día, esa firma MUST NOT poder registrarse.

#### Scenario: Firmantes pendientes
- **WHEN** se consulta un permiso recién emitido
- **THEN** muestra tres firmas pendientes con el cargo y la persona que hoy ocupa cada uno

#### Scenario: Cargo vacante
- **WHEN** se intenta registrar la firma del comisionado y el distrito no tiene comisionado ese día
- **THEN** el sistema rechaza la firma

#### Scenario: El grupo cambia de distrito con el permiso emitido
- **WHEN** un permiso se emite con el grupo en el distrito 1 y antes de la firma del comisionado el grupo pasa al distrito 3
- **THEN** la firma pendiente sigue siendo la del comisionado del distrito 1

#### Scenario: Borrador antes del pase
- **WHEN** un permiso en borrador se emite después de que el grupo pasó al distrito 3
- **THEN** la firma requerida es la del comisionado del distrito 3

## ADDED Requirements

### Requirement: El cierre del grupo anula sus permisos pendientes
Cuando se cierra un grupo, sus permisos en `borrador` y en `emitido` MUST pasar a `anulado`.
Los permisos `firmado` y los ya anulados MUST quedar como están.

#### Scenario: Permiso esperando firmas
- **WHEN** se cierra un grupo con un permiso emitido al que le falta la firma del comisionado
- **THEN** el permiso queda anulado y no admite más firmas

#### Scenario: Permiso firmado
- **WHEN** se cierra un grupo con un permiso firmado
- **THEN** el permiso sigue firmado y su PDF se puede descargar
