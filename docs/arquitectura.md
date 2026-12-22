# Arquitectura de GPS

Mapa de las piezas actuales y de sus fronteras. La [spec de diseño](superpowers/specs/2026-08-24-arquitectura-y-walking-skeleton-design.md) explica las decisiones originales. Los [cambios archivados](../openspec/changes/archive/) registran las decisiones posteriores. Este documento distingue lo existente de lo futuro.

## 1. Vista general

```mermaid
flowchart TB
    web["apps/web · React y Tailwind"] --> api["packages/api · hooks, TanStack Query y transporte HTTP"]
    mobile["apps/mobile · Expo y NativeWind"] --> api
    api -->|POST /graphql| backend["services/backend · Bun.serve y GraphQL Yoga"]
    backend --> modulos["packages/* · módulos de negocio"]
    modulos --> core["packages/core · contratos y capacidades de plataforma"]
    futuro["Futuro: packages/local · composición en el teléfono"] -.-> modulos
```

Web y mobile comparten las reglas puras de `/dominio` y los documentos de API, no los componentes de interfaz. Hoy `packages/api` sólo implementa `transporteHttp`. No existe `packages/local`, transporte local ni base en el teléfono.

## 2. Adentro del backend

```mermaid
flowchart LR
    inicio["index.ts · entorno y recursos"] --> servidor["server.ts · Bun.serve"]
    servidor --> graphql["/graphql · Yoga y Pothos"]
    servidor --> auth["/auth/:proveedor/iniciar y /callback"]
    servidor --> archivos["/archivos/:id · bytes"]
    servidor --> pdf["/permisos/:id/pdf · /grupos/:id/nomina.pdf y .xlsx"]
    servidor --> exportacion["/auditoria.xlsx"]
    servidor --> health["/health"]
    servidor --> web["/* · web estática"]
    graphql --> contexto["context.ts · identidad y alcance por pedido"]
    graphql --> interceptor["auditoria.ts · intentos elevados rechazados"]
```

Un proceso sirve web y API en un puerto, también en desarrollo. Los archivos y las exportaciones viajan por HTTP, no por GraphQL. El interceptor no registra las escrituras exitosas. Cada caso de uso registra su propio evento en la transacción. No hay rate limiting ni caché de respuestas en envelop.

## 3. Arranque: la raíz de composición

```mermaid
flowchart TD
    entorno["index.ts · valida entorno, abre SQLite, prepara sello y almacenamiento"] --> composicion["composicion.ts · componer"]
    lista["modules.ts · lista de módulos"] --> orden["ordenarModulos · dependencias y ciclos"]
    orden --> core["crearCore · reloj, base, eventos, auditoría, ids, secretos, hash, sello, archivos, conversor"]
    composicion --> core
    core --> migraciones["aplicarMigraciones · antes de crear servicios"]
    migraciones --> servicios["crearServicios · createServices(core, dependencias)"]
    servicios --> esquema["componerEsquema · registerSchema y accesoAlModulo"]
    esquema --> servidor["server.ts · escuchar"]
    servicios --> contexto["context.ts · actor y alcance por pedido"]
```

Las dependencias de `Module<S, D>` se tipan contra las claves de `D` y llegan como servicios ya construidos. El registro comprueba dependencias y ciclos al arrancar. `schema.gql` se genera con `bun run schema` y se verifica en CI. No se escribe durante cada arranque. La composición registra en Archivos los autorizadores de los módulos dueños de recursos.

`@gps/core` tiene tres puertas: el índice para plomería del servidor, `@gps/core/graphql` para Pothos y `@gps/core/fechas` para código isomorfo. Un import de valor desde el índice arrastraría dependencias de servidor al bundle mobile.

## 4. Anatomía de un módulo

```mermaid
flowchart LR
    dominio["packages/personas/src/dominio · modelos, reglas, políticas y publico.ts"] --> apps["apps/web y apps/mobile"]
    dominio --> otros["otros módulos"]
    dominio --> servidor["packages/personas/src/servidor · servicios, GraphQL y migraciones"]
    servidor --> backend["services/backend · composición"]
    servidor --> demo["packages/demo · siembra"]
```

`/dominio` es puro e isomorfo. Una decisión que sólo necesita datos recibidos por parámetro vive allí, aunque hoy la invoque sólo el servidor. `publico.ts` expone a otros módulos una interfaz menor que el servicio completo. `/servidor` organiza efectos, persistencia y esquema. `servicio.ts` declara el contrato y compone los casos de uso.

Estructura y Archivos mantienen operaciones cortas en `servicio.ts`. Afiliación y Salidas separan casos de uso cohesivos. No hay una capa de repositorio obligatoria ni un archivo por método. Los enums compartidos de GraphQL usan `enumCompartido` en `@gps/core/graphql`. Así Estructura y Personas registran `Rama` una vez sin mover su catálogo a Core.

Estructura guarda la historia en `periodos_de_distrito`, `periodos_de_grupo`, `periodos_de_unidad` y `distritos_de_grupo`. `cerradoEn` describe el estado actual; los períodos permiten saber cuándo existió cada entidad y en qué distrito estaba un grupo. Un cierre seguido de reapertura agrega un período, no borra el anterior. La consulta `gruposAbiertosEn(fecha)` usa esos períodos para conservar las declaraciones históricas de Afiliación.

El linter prohíbe importar `*/servidor` desde las apps y desde otro módulo. `packages/demo` está exceptuado para la siembra. `@gps/core` no es un módulo de negocio. Los módulos reciben servicios ajenos por `createServices` o por el contexto de los resolvers.

Todo `src/` de un módulo evita `bun:*`, `node:*` y lecturas de archivos. En `/servidor`, el reloj y los ids provienen de `Core`, nunca de la plataforma. Las migraciones importan SQL como texto con una extensión de Bun. Esa carga necesita adaptación para Metro antes de ejecutar módulos en el teléfono. Para crear un módulo, ver [crear un módulo](crear-un-modulo.md).

## 5. Recorrido de una consulta

```mermaid
sequenceDiagram
    participant P as Pantalla
    participant A as packages/api
    participant Y as Yoga
    participant C as context.ts
    participant R as Resolver Pothos
    participant S as Servicio del módulo
    participant B as SQLite
    P->>A: hook de consulta
    A->>Y: transporteHttp · POST /graphql
    Y->>C: construir contexto del pedido
    C-->>Y: actor, alcance y servicios
    Y->>R: resolver con acceso al módulo
    R->>S: operación con alcance
    S->>B: consulta filtrada, si corresponde
    B-->>S: filas
    S-->>P: respuesta por GraphQL y TanStack Query
```

`packages/api` usa documentos tipados y TanStack Query. Su caché persistida se particiona por persona. Web usa IndexedDB y mobile usa AsyncStorage para los datos. La sesión mobile se guarda aparte en `expo-secure-store`. La consulta pública de versión de Sistema no necesita base ni sesión. No todas las consultas pasan por un repositorio.

## 6. Autenticación, alcance y reglas de negocio

```mermaid
flowchart TD
    pedido["Pedido · cookie web o bearer mobile"] --> sesion["auth · sesión opaca por hash"]
    sesion --> funciones["personas · cargos y equipos vigentes"]
    funciones --> expandir["estructura.expandirAlcance · grupos y distritos"]
    expandir --> alcance["Alcance · actor y grupos visibles"]
    alcance --> politica["políticas de operación y campo"]
    alcance --> consulta["servicio · filtro de filas"]
    politica --> resultado["permitir o denegar"]
    consulta --> resultado
```

Google y Apple usan Authorization Code con PKCE, `state`, `nonce` y validación JOSE. Demo ofrece un proveedor interno sólo en ese entorno. La identidad interna es una `Persona`, sin tabla de usuarios ni correlación por correo. Las sesiones duran 30 días, son revocables y no contienen roles. Cada pedido reconstruye las funciones vigentes.

La cookie web es `HttpOnly`. Mobile manda un bearer desde almacenamiento seguro. Invitaciones y recuperaciones usan enlaces de un solo uso, con vencimiento de siete días. Recuperar reemplaza la identidad perdida y revoca las sesiones.

Hay una persona administradora designada. Su sesión ordinaria no tiene alcance global. Debe reautenticarse con una identidad vinculada para elevarse durante diez minutos. La CLI permite reasignarla si pierde sus identidades. No existe mutation equivalente.

La autorización tiene tres capas. `accesoAlModulo` es obligatorio y cerrado por omisión en cada campo raíz. `Alcance` es el primer parámetro de operaciones iniciadas por usuarios. Las políticas puras deciden por operación o campo. La pantalla puede usarlas para ocultar acciones, pero el servidor siempre las aplica. Las operaciones internas como el barrido de Afiliación no reciben un alcance falso.

Un campo GraphQL que devuelve `null` al denegarse debe ser nullable. Las escrituras denegadas lanzan error. El directorio de distritos y grupos es visible para cualquier persona con sesión, pero sus datos internos requieren autorización. Un comisionado alcanza los permisos que firma en su distrito sin acceder al padrón ni a la cuenta corriente de cada grupo.

Personas guarda pertenencias, cargos y equipos con vigencia y revocación. Estructura expande sus ámbitos. Una persona pertenece a una unidad concreta, cuya rama deriva del catálogo. Un grupo puede tener varias unidades de una misma rama. `Persona` no guarda sexo.

El detalle lee `persona(personaId)` con la política del padrón del grupo vigente. Desde ahí se corrigen los datos, incluido el documento y el responsable opcional, y se cambia un dirigente de unidad. Jefatura, Secretaría y el administrador elevado pueden registrar una baja o un cambio de categoría desde hoy: la pertenencia anterior termina la víspera. Si empezó el mismo día, el intervalo queda vacío (`hasta < desde`) y no cuenta como vigente en ninguna fecha. Sólo la baja termina los cargos de grupo y la Secretaría. Los pases de beneficiarios se hacen por lote; desde Unidades se ofrecen destinos de la misma rama al rechazar un cierre por pertenencias vigentes.

`personaPorDocumento` permite a Jefatura, Secretaría, Administración diocesana y el administrador elevado buscar también fuera del propio grupo. La pantalla sólo muestra nombre, apellido y grupo actual. El alta reutiliza la ficha si no tiene pertenencia vigente, e indica si ya está en el grupo o si corresponde un pase. El pase directo entre grupos todavía no existe. Una ventana móvil de un minuto en el servicio de Personas permite diez búsquedas por actor contando también las respuestas del alta que revelan un duplicado. No cuenta las altas exitosas. Usa `core.reloj` y se reinicia con el proceso.

## 7. Dependencias entre módulos

Las flechas indican «depende de». `core` aporta contratos y capacidades a todos, pero no es un módulo de negocio.

```mermaid
flowchart LR
    personas --> estructura
    auth --> personas
    auth --> estructura
    afiliacion --> personas
    afiliacion --> estructura
    tesoreria --> afiliacion
    tesoreria --> estructura
    salidas --> personas
    salidas --> estructura
    salidas --> archivos
    auditoria --> personas
    auditoria --> estructura
    auditoria --> auth
    sistema["sistema · sin dependencias"]
```

Estructura, Archivos y Sistema no dependen de otros módulos. La pertenencia y los cargos viven en Personas. Por eso Personas depende de Estructura y no al revés. Afiliación consulta grupos abiertos y miembros activos para conservar fotografías de las declaraciones. Tesorería consume las declaraciones y lista también grupos cerrados. Cerrar un grupo no elimina su deuda.

Salidas usa Personas para participantes y firmantes, Estructura para unidades y distrito, y Archivos para PDF, escaneos y adjuntos. Archivos no importa Salidas. La raíz de composición registra el autorizador del recurso. Si no hay dueño registrado, no entrega el archivo.

Auditoría lee nombres desde Personas y Estructura. Depende de Auth para migrar el historial de seguridad. Las escrituras de los otros módulos usan `core.auditoria`, no una dependencia hacia el módulo Auditoría.

## 8. Demo, persistencia y portabilidad

```mermaid
flowchart LR
    normal["Backend · SQLite por Drizzle, WAL y archivos en disco"] --> core["Core · base, reloj, almacenamiento y capacidades"]
    demo["Demo · SQLite y archivos en memoria"] --> core
    core --> modulos["Los mismos módulos"]
    local["Futuro · expo-sqlite y archivos locales"] -.-> core
```

`bun run demo` siembra datos sintéticos por los servicios y ofrece perfiles de acceso. En San Jorge, el DNI `55.004.701` muestra la reincorporación; Mateo Zúñiga ya está reincorporado y tiene responsable. El backend abre SQLite en `bd.ts` y espera hasta cinco segundos ante un lock. El bus, el reloj, los ids, los secretos, el hash, el sellador HMAC, el almacenamiento y la conversión HEIC a JPEG entran por `Core`.

Ni las claves de sello ni la ruta de la base ni el directorio de archivos se exponen como configuración de los módulos. Fuera de demo, los archivos van a disco. En demo, van a memoria. El runner de migraciones recibe SQL y usa `core.bd`.

Los imports `with { type: 'text' }` de los módulos dependen de Bun. Requieren una solución para Metro cuando exista `packages/local`. No hay base offline ni sincronización. La caché mobile no equivale a ejecutar los módulos localmente.

## 9. Eventos entre módulos, cierres y cuentas corrientes

```mermaid
flowchart LR
    estructura["Estructura · cierre confirmado"] -->|GrupoCerrado| bus["Core.eventos · bus tipado, síncrono y en proceso"]
    bus --> personas["Personas · termina vínculos"]
    bus --> salidas["Salidas · anula permisos pendientes"]
    personas -->|PertenenciasTerminadas| bus
    bus --> auth["Auth · revoca invitaciones pendientes"]
    estructura -->|DistritoCerrado| bus
    bus -->|cierra cargo de comisionado| personas
    afiliacion["Afiliación · declaración confirmada"] -->|AfiliacionDeclarada| bus
    bus --> tesoreria["Tesorería · cargo de afiliación"]
    pendientes["Generar deudas pendientes · reconciliación"] --> tesoreria
```

Al cerrar un grupo, Estructura guarda el estado, cierra las unidades abiertas y registra el período dentro de una transacción. Después del commit publica `GrupoCerrado`. Personas usa el mismo camino para el cierre y para la baja individual: termina las pertenencias, los cargos de grupo y la Secretaría en la víspera, y revoca los cargos e integrantes de Secretaría que empezaban ese día o después. Después del commit publica `PertenenciasTerminadas`; Auth revoca las invitaciones pendientes de quienes ya no conservan una función. Salidas anula los permisos que aún no están firmados. Cerrar un distrito exige que no tenga grupos abiertos y termina el cargo vigente de comisionado. Las reacciones internas son auditadas y no borran el historial.

El bus espera a los suscriptores en el mismo proceso. Un fallo posterior al commit se registra en el log, no deshace el cierre; no hay broker ni reintentos automáticos. Los suscriptores evitan aplicar dos veces el mismo cierre.

Afiliación publica después del commit. Si falla el suscriptor o falta la cuota, la declaración queda guardada. La reconciliación manual crea el cargo pendiente de forma idempotente.

Tesorería guarda cuotas por período y movimientos inmutables: cargo positivo, pago negativo y anulación de pago positiva. Un saldo positivo es deuda. Uno negativo es saldo a favor. El cargo conserva cantidad y cuota aplicadas, aunque cambien después los datos de referencia. No hay imputación de pagos a cargos ni saldo mutable.

## 10. Salidas, archivos y auditoría

```mermaid
stateDiagram-v2
    [*] --> borrador
    borrador --> emitido: emitir y congelar participantes
    emitido --> firmado: completar tres firmas
    emitido --> anulado: anular
    firmado --> anulado: anular
    anulado --> borradorNuevo: reemitir como nuevo permiso
```

Emitir guarda una fotografía de participantes y un PDF inicial en Archivos. El permiso guarda `hashDelPdf`, que ancla las firmas, y `hashDelContenido`, que identifica el texto canónico impreso en cada hoja. El expediente tiene numeración diocesana consecutiva por año y unicidad en la base. Una falla al generar el PDF puede dejar un hueco, pero no duplica un número.

Editar un permiso emitido exige anular y reemitir. El PDF descargable compone las firmas de la app y agrega los escaneos como anexos. Las tres firmas requeridas corresponden a jefe de grupo, director y comisionado de distrito. La app exige que firme la persona que ocupa el cargo en ese ámbito, incluso si hay elevación administrativa.

Los trazos se sellan con HMAC y la clave identificada en la firma. `hashDelPdf` solo no probaría autoría. La firma en papel guarda el escaneo y la declaración de cargos, pero no verifica el papel. No hay firma con certificado ni re-sellado para retirar claves.

Archivos guarda metadatos en SQLite y bytes fuera de la base. La subida solicita y confirma por GraphQL y transfiere bytes por HTTP. La descarga consulta el autorizador del módulo dueño. Salidas genera PDF en `/servidor`, para no introducir `pdf-lib` en el bundle de mobile.

```mermaid
flowchart LR
    caso["Caso de uso · escritura"] --> tx["Transacción SQLite"]
    tx --> datos["Cambio de datos"]
    tx --> evento["core.auditoria.registrar(datos, tx)"]
    evento --> tabla["eventos_de_auditoria · sólo agregado"]
```

Cada escritura registra un evento en la misma transacción. Una edición guarda `cambios` anterior/nuevo. Altas, firmas y anulaciones guardan un resumen reducido. No se guardan secretos, URLs privadas, bytes ni trazos. Las reacciones internas indican `origenInterno`. Los intentos sensibles rechazados se registran aparte para sobrevivir al rechazo.

El interceptor GraphQL sólo observa la intención elevada rechazada, sin conceder permisos. `ACCIONES_AUDITADAS` en `services/backend/src/auditoria.ts` inventaría las mutations. Su test exige clasificar las nuevas.

La consulta de Auditoría pagina por cursor y combina filtros de fechas, grupo, actor, módulo y acción. Jefatura y Secretaría leen eventos de sus grupos. Sólo la persona administradora elevada lee toda la diócesis y eventos sin grupo. Sin elevación, el servidor excluye los eventos cuyo actor es quien consulta; el mismo filtro rige la exportación. La persona administradora elevada sí ve sus propios eventos. `/auditoria.xlsx` exporta con la misma autorización. El historial anterior de autoridad y seguridad se migró al registro central. Sus tablas originales permanecen para rollback, sin escritores nuevos.

Se registran las consultas de la ficha (`persona.consultar`), nómina (`personas.listar`), búsqueda por documento (`persona.buscarPorDocumento`) y duplicados del alta (`persona.buscarDocumentoEnAlta`, como la búsqueda guarda la cantidad de resultados pero no el documento), exportaciones (`nomina.exportar`), permisos y sus PDF (`permiso.consultar`, `permiso.pdf`), cuentas (`cuenta.consultar`, `cuentas.consultar`) y auditoría (`auditoria.consultar`). El directorio no se registra. El evento identifica el actor, recurso, grupo y contexto reducido —formato o filtros—, nunca copia los datos consultados. El servicio dueño autoriza primero, registra antes de devolver y falla cerrado si no puede registrar. `crearRegistradorDeLecturas(core)` agrupa en memoria las lecturas del mismo actor, módulo, acción y entidad durante diez minutos; la hora viene de `core.reloj`. Si el registro falla, no guarda la combinación y el próximo intento vuelve a registrarla.

Los inicios exitosos y las activaciones generan `sesion.iniciar` con proveedor, plataforma y grupo vigente; una identidad externa no vinculada deja un rechazo con sólo el proveedor y sin actor. `sesion.revocar` también incluye el grupo vigente. Así, Jefatura y Secretaría pueden ver los inicios de su grupo, mientras que los rechazos sin grupo sólo son visibles para la persona administradora elevada.
