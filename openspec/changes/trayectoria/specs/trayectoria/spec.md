## Purpose

La historia scout de una persona: en qué subunidades estuvo y desde cuándo, y qué progresiones
obtuvo —promesas, clases, especialidades—, sobre un catálogo que administra la asociación. Es
un registro que carga el grupo, no una restricción sobre el padrón.

## ADDED Requirements

### Requirement: Fechas de precisión parcial
Las fechas de la trayectoria SHALL admitirse con año (`aaaa`), año y mes (`aaaa-mm`) o día
completo (`aaaa-mm-dd`), y SHALL conservarse con la precisión con que se cargaron. La
historia vieja se reconstruye de los libros y de la memoria, y una fecha inventada al día
sería peor que una imprecisa.

#### Scenario: Sólo el año
- **WHEN** se carga un tramo que empieza en "2019"
- **THEN** el sistema lo acepta y lo devuelve como "2019", sin completar mes ni día

#### Scenario: Fecha imposible
- **WHEN** se carga una fecha como "2019-13" o "2019-02-31"
- **THEN** el sistema rechaza la operación

### Requirement: Tramos en una subunidad
El sistema SHALL permitir registrar que una persona estuvo en una unidad, opcionalmente en una
de sus subunidades, entre dos fechas. La unidad MUST existir, aunque esté cerrada, y la
subunidad MUST ser de esa unidad. `hasta` MAY quedar vacío: sigue ahí. Con las dos fechas
completas, `hasta` MUST NOT ser anterior a `desde`. El tramo MUST NOT validarse contra las
pertenencias.

#### Scenario: Patrulla con período abierto
- **WHEN** se registra que una persona está en la Patrulla Jaguar desde el 2025-08-04, sin `hasta`
- **THEN** ese es su tramo vigente

#### Scenario: Unidad sin subunidad
- **WHEN** se registra que una persona estuvo en la Manada entre "2019" y "2022", sin indicar subunidad
- **THEN** el sistema lo acepta

#### Scenario: Unidad cerrada
- **WHEN** se registra un tramo en una unidad que el grupo ya cerró
- **THEN** el sistema lo acepta

#### Scenario: Subunidad de otra unidad
- **WHEN** se registra un tramo indicando una unidad y una subunidad que no es suya
- **THEN** el sistema rechaza la operación

#### Scenario: Antes de la pertenencia
- **WHEN** se registra un tramo anterior a la pertenencia vigente de la persona
- **THEN** el sistema lo acepta

#### Scenario: Vuelta al revés
- **WHEN** se registra un tramo del 2025-08-04 al 2023-04-10
- **THEN** el sistema rechaza la operación

### Requirement: Los tramos abiertos se cierran solos
Cuando una persona cambia de unidad o su pertenencia termina, el sistema SHALL cerrar sus
tramos abiertos con la víspera de esa fecha. Si el cierre falla, el cambio de la pertenencia
MUST quedar igualmente registrado y la falla SHALL quedar en el log.

#### Scenario: Pase de la Manada a la Tropa
- **WHEN** una persona con un tramo abierto en la Seisena blanca pasa a la Tropa scout el 2026-04-10
- **THEN** ese tramo queda cerrado el 2026-04-09 y la persona no tiene tramo vigente

#### Scenario: Pase a otro grupo
- **WHEN** se acepta el pase de un scout con patrulla a otro grupo
- **THEN** su tramo en la patrulla queda cerrado la víspera

#### Scenario: El pase no depende del cierre
- **WHEN** el cierre del tramo falla
- **THEN** el pase queda registrado igual

### Requirement: Quién está en una subunidad
El sistema SHALL devolver, para una unidad, quiénes tienen un tramo vigente en cada una de sus
subunidades.

#### Scenario: Armado de las patrullas
- **WHEN** se consulta una Tropa scout con dos patrullas
- **THEN** se devuelve quiénes están hoy en cada una

### Requirement: Catálogo de progresiones
Administración diocesana SHALL administrar un catálogo de progresiones, cada una con un nombre,
las ramas en que se puede tomar —una o varias— y si pide un detalle libre. Nadie más MUST poder
modificarlo. El catálogo MUST poder cambiar sin cambiar el código.

#### Scenario: Progresión nueva
- **WHEN** Administración crea "Segunda clase" para la rama Scouts
- **THEN** la jefatura de un grupo puede cargarla a un scout

#### Scenario: Compartida entre ramas
- **WHEN** Administración crea "Promesa scout" para Scouts, Raiders, Rovers y Adultos
- **THEN** se ofrece en las cuatro ramas como una sola progresión

#### Scenario: Jefatura de grupo
- **WHEN** la jefatura de un grupo intenta crear una progresión
- **THEN** el sistema deniega la operación

### Requirement: Renombrar y desactivar progresiones
Administración SHALL poder renombrar y desactivar una progresión, y MUST NOT poder borrarla.
Una progresión desactivada MUST NOT ofrecerse para cargas nuevas y SHALL seguir visible en
quienes ya la tienen. Lo ya cargado MUST conservar el nombre que tenía al cargarse.

#### Scenario: Renombrar
- **WHEN** Administración renombra "Primera clase" a "Clase de pionero"
- **THEN** las cargas nuevas dicen "Clase de pionero" y las anteriores siguen diciendo "Primera clase"

#### Scenario: Desactivar
- **WHEN** Administración desactiva una progresión
- **THEN** ya no se ofrece para cargar y quienes la tenían la siguen teniendo

### Requirement: Registrar una progresión
El sistema SHALL permitir registrar que una persona obtuvo una progresión activa del catálogo en
una fecha. Si la progresión pide detalle, el detalle MUST estar presente y no ser sólo
espacios. Una persona MUST NOT tener dos veces la misma progresión vigente, ni la misma con el
mismo detalle, sin distinguir mayúsculas ni espacios sobrantes.

#### Scenario: Promesa de lobato
- **WHEN** se registra que una persona tomó la promesa de lobato el 2019-12-10
- **THEN** queda en su trayectoria con esa fecha

#### Scenario: La promesa scout es una sola
- **WHEN** una persona que ya tiene la promesa scout la vuelve a tomar como raider
- **THEN** el sistema rechaza la operación

#### Scenario: Especialidades
- **WHEN** una persona tiene la especialidad "Cocinero" y se le carga "Mecánico"
- **THEN** tiene las dos

#### Scenario: Especialidad repetida
- **WHEN** se le carga "cocinero " a quien ya tiene "Cocinero"
- **THEN** el sistema rechaza la operación

#### Scenario: Sin detalle
- **WHEN** se carga una especialidad sin decir de qué
- **THEN** el sistema rechaza la operación

#### Scenario: Progresión desactivada
- **WHEN** se intenta cargar una progresión desactivada
- **THEN** el sistema rechaza la operación

### Requirement: La historia no se valida contra el padrón
El sistema MUST NOT exigir que las progresiones se tomen en orden, ni que la persona estuviera
en una rama donde la progresión se toma, ni que haya una pertenencia registrada en la fecha.

#### Scenario: Promesa scout tomada de grande
- **WHEN** se registra la promesa scout de alguien que entró al grupo como rover y nunca fue scout
- **THEN** el sistema lo acepta

#### Scenario: Fuera de orden
- **WHEN** se registra la segunda clase de alguien que no tiene registrada la tercera
- **THEN** el sistema lo acepta

#### Scenario: Sin pertenencia en esa fecha
- **WHEN** se carga una promesa de 2015, de antes de que el grupo usara el sistema
- **THEN** el sistema lo acepta

### Requirement: Corregir y anular lo cargado
El sistema SHALL permitir corregir la fecha o el detalle de una progresión registrada, y
anularla. Nada MUST borrarse: la corrección y la anulación quedan en la auditoría. Una
corrección MUST respetar la regla de no repetir. Una progresión anulada MUST NOT contar para
esa regla, así que se puede volver a cargar. Los tramos se corrigen y se anulan igual.

#### Scenario: Fecha equivocada
- **WHEN** se corrige la fecha de una promesa de "2019" a "2019-12-10"
- **THEN** la trayectoria muestra la fecha nueva y la auditoría guarda la anterior

#### Scenario: Persona equivocada
- **WHEN** se anula una promesa cargada a quien no correspondía
- **THEN** deja de figurar como obtenida y se le puede cargar a esa persona si alguna vez la toma

### Requirement: Quién carga y quién lee la trayectoria
La trayectoria de una persona la SHALL cargar, corregir y anular la jefatura del grupo al que
pertenece hoy, y su Secretaría. La SHALL leer quien puede ver hoy a la persona. La trayectoria
es de la persona y no del grupo: quien la lee ve también lo cargado en sus grupos anteriores.

#### Scenario: Carga la Secretaría
- **WHEN** la Secretaría del grupo carga una progresión de una persona del grupo
- **THEN** la operación se acepta

#### Scenario: Dirigente de la unidad
- **WHEN** el dirigente de una unidad intenta cargar una progresión de un chico de su unidad
- **THEN** el sistema deniega la operación

#### Scenario: Otro grupo
- **WHEN** la jefatura de un grupo carga la trayectoria de una persona que no es de su grupo
- **THEN** el sistema rechaza la operación

#### Scenario: Historia de antes
- **WHEN** se lee la trayectoria de alguien que se pasó de grupo
- **THEN** se devuelve también lo que cargó su grupo anterior
