## MODIFIED Requirements

### Requirement: La consulta respeta el ámbito y la elevación
Jefatura y Secretaría SHALL poder consultar únicamente los eventos pertenecientes a sus grupos vigentes, y MUST NOT recibir los eventos en los que ellas mismas son el actor. El administrador MUST tener elevación vigente para consultar eventos de toda la diócesis, y con ella SHALL recibir también los propios. Perder la función o vencer la elevación MUST retirar el acceso en el pedido siguiente. La exportación MUST aplicar las mismas reglas que la pantalla.

#### Scenario: Secretaría consulta su grupo
- **WHEN** una integrante vigente de Secretaría consulta la auditoría de su grupo
- **THEN** recibe los eventos de ese grupo y ningún evento de otros ámbitos

#### Scenario: Jefatura intenta consultar otro grupo
- **WHEN** un jefe solicita eventos de un grupo fuera de sus funciones vigentes
- **THEN** el sistema no devuelve esos eventos

#### Scenario: Administrador elevado consulta toda la diócesis
- **WHEN** la persona administradora tiene elevación vigente y consulta la auditoría sin limitarla a un grupo
- **THEN** recibe eventos de todos los módulos y ámbitos

#### Scenario: Elevación vencida
- **WHEN** vence la elevación administrativa
- **THEN** el siguiente pedido deja de tener acceso global a la auditoría

#### Scenario: Acciones propias
- **WHEN** una secretaria consulta la auditoría de su grupo después de dar dos altas, y el jefe corrigió un dato
- **THEN** ve la corrección del jefe y no ve sus dos altas

#### Scenario: Filtrar por uno mismo
- **WHEN** una secretaria filtra la auditoría por su propio nombre como actor
- **THEN** no recibe ningún evento

#### Scenario: Exportación
- **WHEN** la misma secretaria exporta la auditoría de su grupo
- **THEN** el archivo tampoco tiene sus acciones

#### Scenario: Administrador elevado ve lo suyo
- **WHEN** el administrador elevado consulta la auditoría
- **THEN** recibe también los eventos que él mismo generó

## ADDED Requirements

### Requirement: Inicios de sesión
El sistema MUST registrar cada inicio de sesión exitoso, con el proveedor y la plataforma, y
cada intento con una identidad no vinculada como rechazado, sin correo, nombre ni credenciales.
Los inicios y cierres de sesión SHALL asociarse al grupo al que la persona pertenece ese día,
si tiene uno.

#### Scenario: Inicio exitoso
- **WHEN** un dirigente del grupo 42 entra con Google desde el teléfono
- **THEN** queda un evento de inicio de sesión de esa persona, con Google y mobile, en el grupo 42

#### Scenario: La jefatura lo ve
- **WHEN** la jefa del grupo 42 consulta la auditoría
- **THEN** ve ese inicio de sesión

#### Scenario: Cuenta no vinculada
- **WHEN** alguien entra con una cuenta de Apple que no está vinculada a ninguna persona
- **THEN** queda un evento rechazado con el proveedor, sin actor ni datos de la cuenta, que sólo ve el administrador elevado

### Requirement: Acceso a datos personales
El sistema MUST registrar cada consulta de la ficha de una persona, de la nómina de un grupo y
sus exportaciones, del detalle y del PDF de un permiso de salida, de la cuenta corriente de un grupo, del
resumen de cuentas de los grupos, y de la auditoría. El evento MUST decir qué se consultó —la
persona, el grupo, el permiso, el formato o los filtros— y MUST NOT copiar los datos que se
vieron. El directorio MUST NOT registrarse.

#### Scenario: Ficha
- **WHEN** la secretaria abre la ficha de un lobato
- **THEN** queda un evento de consulta con ella como actor y el lobato como persona objetivo

#### Scenario: Exportación de la nómina
- **WHEN** la jefa baja la nómina del grupo en XLSX
- **THEN** queda un evento con el grupo y el formato, sin la lista de personas

#### Scenario: Permiso de salida
- **WHEN** el comisionado abre un permiso de salida para firmarlo
- **THEN** queda un evento de consulta de ese permiso, en el grupo del permiso

#### Scenario: Cuenta corriente
- **WHEN** Tesorería diocesana abre la cuenta corriente del grupo 7
- **THEN** queda un evento de consulta en el grupo 7

#### Scenario: Directorio
- **WHEN** alguien abre el directorio de distritos y grupos
- **THEN** no queda ningún evento

### Requirement: Sin registro no hay datos
Si el acceso a datos personales no puede registrarse, el sistema MUST NOT devolver esos datos y
SHALL informar un error.

#### Scenario: Falla al registrar
- **WHEN** falla el registro de la consulta de una ficha
- **THEN** la ficha no se muestra y la pantalla informa el error
