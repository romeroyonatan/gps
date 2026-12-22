# pertenencia

## Purpose

Cómo empieza, cambia y termina la pertenencia de una persona a un grupo: la baja, el cambio
de categoría, la reincorporación de alguien que ya estuvo y la búsqueda por documento.

## Requirements

### Requirement: Quién cambia la pertenencia
La baja, el cambio de categoría y la reincorporación SHALL poder registrarlos la jefatura y
la Secretaría del grupo de la persona, o del grupo al que se reincorpora. Nadie más MUST poder
hacerlo, salvo el administrador elevado.

#### Scenario: Secretaría da una baja
- **WHEN** una integrante de Secretaría da de baja a una persona de su grupo
- **THEN** la operación se acepta

#### Scenario: Otro grupo
- **WHEN** la jefatura de un grupo intenta dar de baja a una persona de otro grupo
- **THEN** el sistema deniega la operación

### Requirement: Dar de baja a una persona
El sistema SHALL permitir dar de baja a una persona de su grupo. La baja MUST regir desde el
día en que se registra, sin fechas pasadas ni futuras: su pertenencia termina la víspera y
terminan con ella sus cargos de grupo y su Secretaría. Nada se borra. Si la pertenencia empezó ese
mismo día, la baja la anula: MUST NOT contar como vigente en ninguna fecha.

#### Scenario: Baja
- **WHEN** la Secretaría da de baja a un scout que dejó de venir
- **THEN** desde ese día no figura en la nómina del grupo ni entra en las declaraciones de afiliación

#### Scenario: Historia
- **WHEN** después de la baja se consulta la nómina a una fecha anterior
- **THEN** la persona aparece

#### Scenario: Con cargo y Secretaría
- **WHEN** se da de baja a un dirigente que es jefe de rama e integra Secretaría
- **THEN** pierde el cargo y la Secretaría desde ese día, y los dos quedan en el historial

#### Scenario: Alta por error
- **WHEN** se da de baja hoy a alguien que se dio de alta hoy por error, con un cargo
- **THEN** no figura en la nómina ni en una declaración de hoy, su cargo queda revocado, y la pertenencia anulada sigue en el historial y en la auditoría

#### Scenario: Invitación pendiente
- **WHEN** se da de baja a una persona que se queda sin ninguna función y tenía una invitación sin usar
- **THEN** la invitación queda revocada

### Requirement: Cambiar de categoría
El sistema SHALL permitir cambiar la categoría de una persona de su grupo, desde el día en que
se registra: la pertenencia vigente termina la víspera y empieza otra con la categoría nueva.
Para beneficiario o dirigente MUST elegirse una unidad abierta del grupo; un adherente MUST
quedar sin unidad. Cargos y Secretaría MUST conservarse. Si la pertenencia vigente empezó
ese mismo día, queda anulada y la nueva la reemplaza desde hoy.

#### Scenario: Dirigente a adherente
- **WHEN** un dirigente que es director del grupo pasa a adherente
- **THEN** sale de su unidad, deja de tener el acceso de dirigente y sigue siendo director

#### Scenario: Adherente a dirigente
- **WHEN** un adherente pasa a dirigente en la Manada
- **THEN** queda en la Manada con categoría activo y tiene el acceso de dirigente desde ese día

#### Scenario: Misma categoría
- **WHEN** se elige la categoría que la persona ya tiene
- **THEN** el sistema rechaza la operación

#### Scenario: Sin unidad
- **WHEN** se pasa a alguien a beneficiario sin elegir unidad
- **THEN** el sistema rechaza la operación

#### Scenario: Categoría mal cargada en el alta
- **WHEN** se cambia hoy a dirigente a alguien que se dio de alta hoy como beneficiario
- **THEN** figura como dirigente desde hoy, nunca figuró como beneficiario, y la pertenencia anulada sigue en el historial

### Requirement: Buscar a una persona por documento
Jefatura, Secretaría y Administración diocesana SHALL poder buscar por tipo y número de
documento, incluso fuera de su grupo. El resultado MUST mostrar sólo nombre, apellido y grupo
actual. El sistema MUST limitar a diez por minuto por persona, contando aciertos, búsquedas
sin resultado y altas duplicadas, pero no altas exitosas.

#### Scenario: Persona de otro grupo
- **WHEN** la jefatura busca un documento de alguien de otro grupo
- **THEN** ve su nombre, su apellido y el nombre de su grupo, y nada más

#### Scenario: Persona sin grupo
- **WHEN** busca el documento de alguien que se dio de baja
- **THEN** ve su nombre y su apellido, sin grupo

#### Scenario: Límite
- **WHEN** una persona hace la undécima búsqueda en el mismo minuto
- **THEN** el sistema la rechaza con un mensaje que dice cuándo puede volver a intentar

#### Scenario: Límite compartido con el alta
- **WHEN** la persona agotó el límite y se intenta un alta con un documento duplicado
- **THEN** el sistema rechaza sin revelar el estado del duplicado; un alta con un documento nuevo sigue permitida

#### Scenario: Administración diocesana
- **WHEN** Administración busca el documento de quien va a designar como primera jefatura
- **THEN** ve su nombre, su apellido y su grupo actual, si tiene

#### Scenario: Sin función habilitada
- **WHEN** alguien que no es jefatura ni Secretaría de ningún grupo, ni Administración diocesana, busca un documento
- **THEN** el sistema deniega la búsqueda

### Requirement: Auditar la búsqueda por documento
El sistema MUST auditar las búsquedas y las respuestas que revelan un duplicado en el alta,
con la cantidad de resultados y sin el documento buscado.

#### Scenario: No se puede registrar la lectura
- **WHEN** falla la auditoría de la búsqueda o de una respuesta con duplicado
- **THEN** el sistema no devuelve el resultado

### Requirement: Reincorporar a una persona
El alta SHALL buscar el documento antes de crear la persona. Si es de alguien sin
pertenencia vigente, SHALL ofrecer reincorporarlo al grupo reutilizando su ficha, desde el día
en que se registra, con la categoría y la unidad que se elijan. Si es de alguien de otro
grupo, MUST rechazar el alta e indicar que corresponde un pase.

#### Scenario: Vuelve un ex scout
- **WHEN** la Secretaría carga el DNI de alguien dado de baja hace dos años
- **THEN** se le ofrece reincorporarlo, y al confirmar la persona vuelve al grupo con su historia anterior intacta

#### Scenario: Ficha sin duplicar
- **WHEN** se reincorpora a una persona
- **THEN** sigue habiendo una sola persona con ese documento

#### Scenario: Está en otro grupo
- **WHEN** se carga el DNI de alguien con pertenencia vigente en otro grupo
- **THEN** el sistema rechaza el alta e indica que corresponde un pase entre grupos

#### Scenario: Ya está en el grupo
- **WHEN** se carga el DNI de alguien que ya pertenece al grupo
- **THEN** el sistema rechaza el alta e indica que ya está en el grupo
