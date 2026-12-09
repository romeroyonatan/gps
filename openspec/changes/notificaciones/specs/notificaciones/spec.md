## Purpose

La bandeja de notificaciones de cada persona: qué tiene que hacer y para cuándo, y qué conviene
que sepa, pensada para resolverse en pocos minutos y no para retener la atención.

## ADDED Requirements

### Requirement: Acciones e informativos
Cada notificación SHALL ser una acción o un informativo. Una acción SHALL tener una fecha
límite y estar pendiente, resuelta o vencida. Un informativo MUST NOT tener estado más allá de
si cada persona lo leyó.

#### Scenario: Acción
- **WHEN** se emite un permiso de salida
- **THEN** cada firmante recibe una acción pendiente con la fecha de inicio de la salida como límite

#### Scenario: Informativo
- **WHEN** se acepta una solicitud de pase que pidió un grupo
- **THEN** ese grupo recibe un informativo sin leer, sin nada para hacer

### Requirement: Destinatarios por función
Cada notificación SHALL dirigirse a una función en un ámbito. Una persona SHALL ver las
notificaciones de las funciones que ocupa hoy, incluidas las anteriores a haberla asumido, y
MUST NOT ver las de funciones que ya no ocupa, aunque las haya visto antes.

#### Scenario: Nuevo comisionado
- **WHEN** cambia el comisionado de un distrito mientras hay una firma pendiente
- **THEN** el nuevo comisionado la ve y el anterior ya no

#### Scenario: Nueva Secretaría
- **WHEN** alguien se incorpora a la Secretaría de un grupo con una acción pendiente
- **THEN** la ve en su bandeja

#### Scenario: Pierde la función
- **WHEN** una persona deja la Secretaría de un grupo
- **THEN** deja de ver todas las notificaciones dirigidas a esa Secretaría

### Requirement: Una acción resuelta deja de pedir atención
Cuando alguien hace lo que la acción pedía, o el trámite se cancela, la acción MUST quedar
resuelta y SHALL figurar como leída para todos sus destinatarios, sin importar lo que cada uno
había marcado. Quedan en el historial con su resolución.

#### Scenario: Firmó otro
- **WHEN** el comisionado registra su firma
- **THEN** su acción queda resuelta y leída

#### Scenario: Permiso anulado
- **WHEN** se anula un permiso con firmas pendientes
- **THEN** las tres acciones quedan resueltas como anuladas y leídas

### Requirement: Acciones vencidas
Una acción pendiente cuya fecha límite ya pasó SHALL figurar como vencida y MUST pasar al
historial: no se puede hacer, así que MUST NOT ocupar el lugar de lo pendiente.

#### Scenario: Salida sin firma
- **WHEN** termina el día de inicio de una salida y falta la firma del director
- **THEN** su acción figura vencida en el historial

### Requirement: Lectura individual
Cada persona SHALL poder marcar una notificación como leída o como no leída, sin afectar a los
demás destinatarios. Las notificaciones MUST NOT poder borrarse.

#### Scenario: Dos secretarios
- **WHEN** uno de los dos integrantes de Secretaría marca un aviso como leído
- **THEN** sigue sin leer para el otro

#### Scenario: Volver a marcar
- **WHEN** una persona marca como no leído un informativo que ya había leído
- **THEN** vuelve a figurarle sin leer

### Requirement: Orden de la bandeja
La bandeja SHALL mostrar primero las acciones pendientes, de la fecha límite más cercana a la
más lejana; después los informativos sin leer, del más nuevo al más viejo; y al final el
historial —lo resuelto, lo vencido y lo leído—, del más nuevo al más viejo. Leer una acción
pendiente MUST NOT bajarla de lugar.

#### Scenario: Dos firmas pendientes
- **WHEN** una persona tiene una firma para una salida del sábado y otra para una del mes que viene
- **THEN** la del sábado aparece primero

#### Scenario: Acción leída
- **WHEN** una persona marca como leída una acción pendiente
- **THEN** sigue arriba, entre las pendientes

### Requirement: Páginas de veinte
La bandeja SHALL mostrar las veinte primeras según su orden y SHALL permitir pedir las
siguientes de a veinte.

#### Scenario: Historial largo
- **WHEN** una persona tiene cincuenta notificaciones
- **THEN** ve veinte y puede pedir las veinte siguientes y después las diez restantes

### Requirement: Contador
El sistema SHALL mostrar en la cabecera cuántas acciones pendientes y cuántos informativos sin
leer tiene la persona.

#### Scenario: Todo hecho
- **WHEN** una persona no tiene acciones pendientes ni informativos sin leer
- **THEN** la cabecera no muestra ningún número

### Requirement: La bandeja se actualiza sola
Mientras la app está abierta, la bandeja y el contador SHALL actualizarse cuando cambia una
notificación dirigida a una función de la persona, sin que tenga que recargar. La señal que
lo provoca MUST NOT llevar el contenido del aviso. Si la conexión se corta, SHALL volver a
conectarse y a pedir la bandeja.

#### Scenario: Llega una firma para hacer
- **WHEN** el comisionado tiene la app abierta y se emite un permiso de su distrito
- **THEN** su contador sube sin recargar

#### Scenario: Otro resolvió
- **WHEN** dos integrantes de Secretaría tienen la app abierta y uno resuelve una acción
- **THEN** al otro le pasa al historial sin recargar

#### Scenario: Corte de conexión
- **WHEN** se corta la conexión y en ese tiempo llega un aviso
- **THEN** al reconectarse la bandeja lo muestra

### Requirement: El aviso no revela datos
Una notificación SHALL llevar sólo un texto breve y un enlace al trámite. Abrir el trámite
MUST pasar por la autorización del módulo dueño, como cualquier otra consulta.

#### Scenario: Enlace sin permiso
- **WHEN** alguien que dejó la función abre el enlace de un aviso que había visto
- **THEN** el trámite no se muestra
