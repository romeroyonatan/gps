# unidades

## Purpose

Las unidades en que se subdivide un grupo scout —la Manada, las dos Tropas, el Clan—, cada
una de una rama y con su sexo y su nombre, y la pertenencia de las personas a ellas.

## Requirements

### Requirement: Cómo se llama la unidad de cada rama
Cada rama SHALL declarar el nombre del tipo de unidad que le corresponde: Castores es
Colonia, Lobatos es Manada, Scouts es Tropa scout, Raiders es Tropa raider, Rovers es Clan y
Adultos es Tropa.

#### Scenario: Nombre del tipo
- **WHEN** se pide el tipo de unidad de la rama Scouts
- **THEN** es "Tropa scout"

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

### Requirement: Nombre para mostrar
El sistema SHALL componer el nombre para mostrar de una unidad con el tipo de unidad de su
rama, su nombre propio y su sexo, y SHALL exponerlo para que las pantallas no lo compongan
cada una a su manera.

#### Scenario: Composición
- **WHEN** se muestra una unidad de rama Scouts, femenina, llamada "Santa Juana"
- **THEN** se lee "Tropa scout Santa Juana · femenina"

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
- **THEN** el sistema rechaza la operación y ofrece reabrir la cerrada

#### Scenario: Unidad con gente
- **WHEN** se intenta cerrar una unidad con un beneficiario vigente
- **THEN** el sistema rechaza la operación hasta que se lo pase a otra unidad o se lo dé de baja

#### Scenario: Ingreso a una unidad cerrada
- **WHEN** se da de alta a una persona en una unidad cerrada
- **THEN** el sistema rechaza la operación

### Requirement: La persona pertenece a una unidad
Una pertenencia de categoría beneficiario o activo SHALL indicar una unidad abierta del
grupo, y su rama SHALL derivarse de esa unidad. Una pertenencia de categoría adherente MUST
NOT indicar unidad. Quién va a qué unidad lo deciden los dirigentes: el sistema MAY proponer
una unidad a partir de la edad de la persona, pero MUST NOT rechazar una unidad a partir de
datos de la persona.

#### Scenario: Alta en una unidad
- **WHEN** se da de alta a un beneficiario en la Tropa scout "Santa Juana"
- **THEN** su pertenencia queda en esa unidad y su rama es Scouts

#### Scenario: Beneficiario sin unidad
- **WHEN** se da de alta a un beneficiario sin indicar unidad
- **THEN** el sistema rechaza la operación

#### Scenario: Adherente con unidad
- **WHEN** se da de alta a un adherente indicando una unidad
- **THEN** el sistema rechaza la operación

#### Scenario: Unidad de otro grupo
- **WHEN** se da de alta a una persona en una unidad que no es del grupo al que ingresa
- **THEN** el sistema rechaza la operación

#### Scenario: Cualquiera en cualquier unidad
- **WHEN** se da de alta a una persona en una unidad masculina y en otra ocasión en una femenina
- **THEN** el sistema acepta las dos sin objetar nada sobre la persona

#### Scenario: Edad fuera del rango de la rama
- **WHEN** se da de alta a un beneficiario de 12 años en la Manada
- **THEN** el sistema acepta la operación

### Requirement: Las unidades del grupo
El sistema SHALL devolver, para un grupo, sus unidades abiertas con su rama, su sexo y su
nombre. Cuánta gente tiene cada una no se devuelve acá: quien pregunta por las unidades no
conoce a las personas, y las pantallas ya reciben la nómina del grupo y agrupan por unidad.

#### Scenario: Listado
- **WHEN** se consulta un grupo con una Manada y dos Tropas scout
- **THEN** se devuelven las tres con su rama, su sexo y su nombre

### Requirement: Las ramas abiertas se derivan
Las ramas abiertas de un grupo SHALL ser las ramas de sus unidades abiertas, sin repetir.

#### Scenario: Dos unidades de la misma rama
- **WHEN** un grupo tiene dos Tropas scout y una Manada
- **THEN** sus ramas abiertas son Scouts y Lobatos

### Requirement: Un dirigente cambia de unidad
La jefatura y la Secretaría del grupo SHALL poder pasar a una persona de categoría activo
a otra unidad abierta de su grupo a partir de una fecha. El cambio MUST cerrar la
pertenencia vigente el día anterior a esa fecha y abrir una nueva en la unidad elegida
desde esa fecha, en una sola operación, para que quede el historial y cualquier consulta a
una fecha pasada vea la unidad de ese día. La fecha MUST NOT ser futura y MUST ser
posterior al comienzo de la pertenencia vigente. Las personas de otra categoría MUST NOT
cambiar de unidad por esta vía: los beneficiarios usan la ceremonia o el pase dentro de
la misma rama.

#### Scenario: Pase de la Manada a la Tropa
- **WHEN** la jefa del grupo pasa a un dirigente de la Manada a la Tropa scout desde hoy
- **THEN** la nómina lo muestra en la Tropa y su pertenencia anterior queda cerrada ayer

#### Scenario: Consulta al pasado
- **WHEN** después del pase se consultan los miembros del grupo a una fecha anterior
- **THEN** el dirigente aparece en la Manada

#### Scenario: Cargos y equipos intactos
- **WHEN** cambia de unidad un dirigente que es jefe de rama e integra Secretaría
- **THEN** conserva el cargo y el equipo

#### Scenario: Beneficiario
- **WHEN** se intenta cambiar de unidad a un beneficiario
- **THEN** el sistema rechaza la operación

#### Scenario: Misma unidad
- **WHEN** se elige la unidad en la que ya está
- **THEN** el sistema rechaza la operación

#### Scenario: Fecha futura
- **WHEN** se indica una fecha posterior a hoy
- **THEN** el sistema rechaza la operación

#### Scenario: Fecha anterior a la pertenencia vigente
- **WHEN** se indica una fecha igual o anterior al comienzo de la pertenencia vigente
- **THEN** el sistema rechaza la operación

#### Scenario: Unidad cerrada o de otro grupo
- **WHEN** se elige una unidad cerrada o de otro grupo
- **THEN** el sistema rechaza la operación

### Requirement: Pase de unidad
El sistema SHALL permitir registrar, en una misma operación, el pase de varios beneficiarios
de un grupo a otra unidad en una fecha, como parte de la ceremonia. Cada pase SHALL cerrar la pertenencia vigente de la
persona el día anterior a la fecha del pase y abrir una nueva en el mismo grupo, en la unidad
destino, desde la fecha del pase. La operación MUST aplicar todos los pases o ninguno.

La fecha del pase MUST ser una fecha real, MUST NOT ser futura y MUST ser posterior al
comienzo de la pertenencia vigente de cada persona. Cada persona MUST tener pertenencia
vigente en el grupo, de categoría beneficiario, en la unidad de origen indicada. La unidad
destino MUST ser uno de los destinos del pase de esa unidad de origen. Lo registran la
jefatura del grupo o su Secretaría.

#### Scenario: Pase de la Manada a la Tropa
- **WHEN** se registra el pase de un lobato de la Manada a la Tropa scout "Santa Juana" el 2026-04-10
- **THEN** su pertenencia en la Manada termina el 2026-04-09, tiene una nueva en la Tropa scout "Santa Juana" desde el 2026-04-10 como beneficiario, y el grupo no cambia

#### Scenario: La historia queda
- **WHEN** se consulta en qué unidad estaba esa persona el 2026-03-01
- **THEN** la respuesta es la Manada

#### Scenario: Uno falla, no pasa ninguno
- **WHEN** se registran tres pases y uno de ellos es de una persona que ya no tiene pertenencia vigente en la unidad de origen
- **THEN** el sistema rechaza la operación y ninguna de las tres pertenencias cambia

#### Scenario: Fecha futura
- **WHEN** se registra un pase con fecha posterior a hoy
- **THEN** el sistema rechaza la operación

#### Scenario: Fecha anterior al ingreso
- **WHEN** se registra el pase de una persona con una fecha igual o anterior al comienzo de su pertenencia vigente
- **THEN** el sistema rechaza la operación

#### Scenario: Dirigente en la lista
- **WHEN** se registra el pase de una persona de categoría activo
- **THEN** el sistema rechaza la operación

#### Scenario: Destino que no corresponde
- **WHEN** se registra el pase de un lobato de la Manada al Clan
- **THEN** el sistema rechaza la operación

#### Scenario: Sin permiso
- **WHEN** alguien que no es de la jefatura ni de la Secretaría del grupo registra un pase
- **THEN** el sistema rechaza la operación

### Requirement: Pase dentro de la misma rama
La jefatura y la Secretaría del grupo SHALL poder pasar, en una misma operación, a uno o
varios beneficiarios a otra unidad abierta de su misma rama en el grupo. Cada pase cierra la
pertenencia vigente la víspera de la fecha y abre otra en la unidad destino, con la misma
categoría. La operación MUST aplicar todos los pases o ninguno, y la fecha sigue las mismas
reglas que el pase de unidad.

#### Scenario: Vaciar una tropa
- **WHEN** se pasa a los doce scouts de la Tropa scout "San Jorge" a la Tropa scout "Santa Juana"
- **THEN** quedan todos en "Santa Juana" como beneficiarios y "San Jorge" queda vacía

#### Scenario: Otra rama
- **WHEN** se pide el pase de un scout a la Manada por esta vía
- **THEN** el sistema rechaza la operación: el cambio de rama es la ceremonia de pases

#### Scenario: Uno falla, no pasa ninguno
- **WHEN** en un lote de tres uno ya no está en la unidad de origen
- **THEN** el sistema rechaza la operación y ninguno cambia de unidad

#### Scenario: Dirigente
- **WHEN** se incluye a un dirigente en el lote
- **THEN** el sistema rechaza la operación: los dirigentes cambian de unidad desde su ficha

### Requirement: Destinos del pase
En la ceremonia, los destinos del pase de una unidad SHALL ser las unidades abiertas del grupo de la rama
siguiente a la suya según el catálogo de ramas, y la persona SHALL seguir siendo
beneficiario. Desde una unidad de la rama Rovers los destinos SHALL ser, además de las
unidades de la rama Adultos como beneficiario, cualquier unidad abierta del grupo como
activo, es decir como dirigente. Una unidad de la rama Adultos MUST NOT tener destinos de
pase.

Cuando hay más de un destino posible, el sistema SHALL proponer el de una unidad del mismo
sexo que la unidad de origen si hay exactamente uno así, y ninguno en otro caso.

#### Scenario: Un solo destino
- **WHEN** un grupo tiene una Manada y una sola Tropa scout
- **THEN** el destino del pase de la Manada es esa Tropa scout, ya propuesto

#### Scenario: Dos tropas y origen masculino
- **WHEN** el grupo tiene una Manada masculina, una Tropa scout masculina y una femenina
- **THEN** los destinos de la Manada son las dos tropas y se propone la masculina

#### Scenario: Origen mixto
- **WHEN** el grupo tiene una Manada mixta, una Tropa scout masculina y una femenina
- **THEN** los destinos son las dos tropas y no se propone ninguna

#### Scenario: Del Clan
- **WHEN** el grupo tiene un Clan, una Tropa de adultos, una Manada y una Tropa scout
- **THEN** los destinos del Clan son la Tropa de adultos como beneficiario, y la Manada, la Tropa scout, el propio Clan y la Tropa de adultos como dirigente

#### Scenario: Pase a dirigente
- **WHEN** se registra el pase de un rover a dirigente en la Manada
- **THEN** su nueva pertenencia es en la Manada con categoría activo

#### Scenario: Adultos
- **WHEN** se piden los destinos de una unidad de la rama Adultos
- **THEN** no hay ninguno

### Requirement: Candidatos al pase
El sistema SHALL proponer, para cada unidad elegida y una fecha de pase, a sus beneficiarios
con pertenencia vigente en dos grupos: los que a la fecha del pase tienen una edad igual o
mayor al límite superior de su rama, propuestos para pasar, y los que llegan a ese límite
dentro de los 12 meses siguientes a la fecha del pase, ofrecidos sin proponer. Los activos y
los adherentes MUST NOT aparecer. La propuesta MUST NOT limitar el pase: quien registra
decide a quién pasar entre los candidatos.

#### Scenario: Cumple la edad
- **WHEN** en la Manada hay un lobato que tiene 10 años el día del pase
- **THEN** aparece entre los propuestos para pasar

#### Scenario: Está cerca
- **WHEN** en la Manada hay un lobato que cumple 10 años cuatro meses después del pase
- **THEN** aparece entre los cercanos, sin proponer

#### Scenario: Lejos de la edad
- **WHEN** en la Manada hay un lobato que cumple 10 años dos años después del pase
- **THEN** no aparece

#### Scenario: La edad es la del día del pase
- **WHEN** un lobato cumple 10 años entre la fecha del pase y hoy
- **THEN** aparece entre los cercanos, no entre los propuestos

#### Scenario: Dirigentes afuera
- **WHEN** la Manada tiene un dirigente de 30 años
- **THEN** no aparece entre los candidatos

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
