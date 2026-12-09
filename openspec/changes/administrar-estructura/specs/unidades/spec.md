## MODIFIED Requirements

### Requirement: Abrir una unidad
El sistema SHALL permitir abrir una unidad en un grupo abierto, indicando su rama, su sexo
—masculina, femenina o mixta— y su nombre. El nombre MUST estar presente y no ser sólo
espacios. Dos unidades del mismo grupo MUST NOT tener la misma rama y el mismo nombre,
aunque una de ellas esté cerrada: si el nombre es de una unidad cerrada de esa rama, el
sistema MUST rechazar la apertura y ofrecer reabrir la cerrada.

#### Scenario: Dos tropas scout
- **WHEN** se abren en un grupo dos unidades de rama Scouts, una femenina llamada "Santa Juana" y una masculina llamada "San Jorge"
- **THEN** las dos quedan abiertas en ese grupo

#### Scenario: Dos unidades iguales
- **WHEN** se abre una unidad de rama Scouts con un nombre que ya tiene otra unidad abierta de rama Scouts en el mismo grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Nombre de una unidad cerrada
- **WHEN** se abre una Tropa scout "San Jorge" en un grupo que tiene una Tropa scout "San Jorge" cerrada
- **THEN** el sistema rechaza la operación y ofrece reabrir la cerrada

#### Scenario: Mismo nombre en otra rama
- **WHEN** se abre una Tropa raider "San Jorge" en un grupo que ya tiene una Tropa scout "San Jorge"
- **THEN** las dos quedan abiertas

#### Scenario: Mismo nombre en otro grupo
- **WHEN** se abre una Tropa scout "San Jorge" en un grupo, y otro grupo ya tiene una Tropa scout "San Jorge"
- **THEN** la operación se acepta

#### Scenario: Sin nombre
- **WHEN** se abre una unidad con el nombre vacío o en blanco
- **THEN** el sistema rechaza la operación

#### Scenario: Grupo cerrado
- **WHEN** se abre una unidad en un grupo cerrado o inexistente
- **THEN** el sistema rechaza la operación

### Requirement: Cerrar una unidad
El sistema SHALL permitir cerrar una unidad abierta sólo si no tiene personas con
pertenencia vigente en ella. Una unidad cerrada MUST NOT admitir pertenencias nuevas y MUST
NOT aparecer entre las unidades abiertas del grupo, y su rama y su nombre MUST seguir
ocupados por ella.

#### Scenario: Cierre
- **WHEN** se cierra una unidad abierta sin gente
- **THEN** deja de aparecer entre las unidades del grupo

#### Scenario: Reabrir con el mismo nombre
- **WHEN** se abre una unidad con la misma rama y el mismo nombre que una unidad ya cerrada del grupo
- **THEN** el sistema rechaza la apertura y ofrece reabrir la cerrada

#### Scenario: Unidad con gente
- **WHEN** se intenta cerrar una unidad con un beneficiario vigente
- **THEN** el sistema rechaza la operación hasta que se lo pase a otra unidad o se lo dé de baja

#### Scenario: Ingreso a una unidad cerrada
- **WHEN** se da de alta a una persona en una unidad cerrada
- **THEN** el sistema rechaza la operación

## ADDED Requirements

### Requirement: Quién administra las unidades
La jefatura y la Secretaría de un grupo SHALL poder abrir, cerrar, reabrir y renombrar las
unidades de su grupo. Administración diocesana SHALL poder abrir una unidad en un grupo sin
jefatura vigente, para ponerlo en marcha. Nadie más MUST poder hacerlo.

#### Scenario: El grupo abre una unidad
- **WHEN** la Secretaría de un grupo abre una Colonia
- **THEN** la operación se acepta

#### Scenario: Otro grupo
- **WHEN** la jefatura de un grupo intenta cerrar una unidad de otro grupo
- **THEN** el sistema deniega la operación

#### Scenario: Administración sobre un grupo en marcha
- **WHEN** Administración intenta abrir una unidad en un grupo que tiene jefe vigente
- **THEN** el sistema deniega la operación

### Requirement: Reabrir una unidad
El sistema SHALL permitir reabrir una unidad cerrada de un grupo abierto. La unidad
reabierta SHALL ser la misma, con su rama, su sexo, su nombre y su historia, y MUST NOT
recuperar a nadie: quienes estuvieron en ella no vuelven solos.

#### Scenario: Reapertura
- **WHEN** se reabre la Tropa scout "San Jorge" que estaba cerrada
- **THEN** vuelve a estar entre las unidades del grupo, sin gente

#### Scenario: Historia conservada
- **WHEN** se consulta una pertenencia de antes del cierre en esa unidad
- **THEN** apunta a la misma unidad reabierta

### Requirement: Renombrar una unidad
El sistema SHALL permitir cambiar el nombre propio de una unidad. El nombre nuevo MUST
cumplir las mismas reglas que al abrirla, incluidas las unidades cerradas de esa rama y
grupo. Renombrar MUST NOT cambiar su rama, su sexo ni su gente.

#### Scenario: Nombre por omisión
- **WHEN** la jefatura renombra una unidad llamada "Tropa scout" a "San Jorge"
- **THEN** la nómina la muestra como "Tropa scout San Jorge" con la misma gente

#### Scenario: Nombre ocupado
- **WHEN** se renombra una unidad con el nombre de otra de la misma rama del grupo, abierta o cerrada
- **THEN** el sistema rechaza la operación

### Requirement: Períodos de una unidad
El sistema SHALL conservar cada período en que una unidad estuvo abierta.

#### Scenario: Cerrada y reabierta
- **WHEN** una unidad cerró en 2024 y se reabrió en 2026
- **THEN** su historia muestra los dos períodos abiertos y el intervalo cerrado
