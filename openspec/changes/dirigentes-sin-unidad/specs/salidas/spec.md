# Dirigentes sin unidad en salidas

## ADDED Requirements

### Requirement: Selección de un dirigente sin unidad
Una persona con pertenencia de dirigente sin unidad vigente en el grupo a la fecha de inicio SHALL ser elegible para agregarse manualmente a la salida como dirigente. Seleccionar unidades participantes MUST NOT sumarla automáticamente ni asignarle una rama.

#### Scenario: Seleccionar la Manada
- **WHEN** la jefatura selecciona la Manada para un permiso en borrador
- **THEN** elegir esa unidad no suma al dirigente sin unidad a la nómina

#### Scenario: Agregar a cargo de la actividad
- **WHEN** la jefatura agrega explícitamente al dirigente sin unidad de su grupo
- **THEN** figura como dirigente y puede ser responsable con las mismas reglas que el resto
