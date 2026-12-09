## ADDED Requirements

### Requirement: Cómo se llama la subunidad de cada rama
Cada rama SHALL declarar el nombre del tipo de subunidad en que se divide su unidad:
Lobatos es Seisena, Scouts, Raiders y Adultos son Patrulla, y Rovers es Equipo. Castores
MUST NOT declarar ninguno mientras no se confirme el suyo, y una unidad de una rama sin tipo
de subunidad MUST NOT admitir subunidades.

#### Scenario: Nombre del tipo
- **WHEN** se pide el tipo de subunidad de la rama Scouts
- **THEN** es "Patrulla"

#### Scenario: Rama sin subunidad
- **WHEN** se abre una subunidad en una unidad de la rama Castores
- **THEN** el sistema rechaza la operación

### Requirement: Abrir, cerrar, reabrir y renombrar una subunidad
La jefatura y la Secretaría del grupo SHALL poder abrir una subunidad en una unidad abierta,
cerrarla, reabrirla y renombrarla. El nombre MUST estar presente y MUST NOT repetirse dentro de
la unidad, aunque la otra esté cerrada: en ese caso se ofrece reabrirla. Reabrir recupera la
misma subunidad, sin nadie adentro.

#### Scenario: Dos patrullas
- **WHEN** se abren en una Tropa scout las patrullas "Águila" y "Jaguar"
- **THEN** las dos quedan abiertas en esa unidad

#### Scenario: Nombre de una cerrada
- **WHEN** se abre una patrulla "Águila" en una unidad que tiene una "Águila" cerrada
- **THEN** el sistema rechaza la apertura y ofrece reabrir la cerrada

#### Scenario: Mismo nombre en otra unidad
- **WHEN** se abre una patrulla "Águila" en una Tropa scout y otra "Águila" en la otra Tropa scout del grupo
- **THEN** las dos quedan abiertas

#### Scenario: Unidad cerrada
- **WHEN** se abre una subunidad en una unidad cerrada
- **THEN** el sistema rechaza la operación

#### Scenario: Sin permiso
- **WHEN** alguien que no es de la jefatura ni de la Secretaría del grupo abre o cierra una subunidad
- **THEN** el sistema rechaza la operación

### Requirement: Las subunidades de una unidad
El sistema SHALL devolver, para una unidad, sus subunidades abiertas con su nombre, y las
cerradas para ofrecer reabrirlas. Quiénes están en cada una no se devuelve acá: la estructura
no conoce a las personas.

#### Scenario: Listado
- **WHEN** se consulta una Tropa scout con dos patrullas abiertas y una cerrada
- **THEN** se devuelven las dos abiertas, y la cerrada aparte
