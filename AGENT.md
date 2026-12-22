# GPS — Referencia para agentes

CRM para gestionar los scouts de la asociación. Diseño completo en
`docs/superpowers/specs/2026-08-24-arquitectura-y-walking-skeleton-design.md`.
Mapa de piezas en `docs/arquitectura.md`. Tutorial en prosa en `docs/crear-un-modulo.md`.

## Vocabulario: módulo ≠ plugin

- **Módulo**: una unidad de negocio nuestra (`sistema`, `estructura`).
  Interfaz `Module`, registrados en `services/backend/src/modules.ts`.
- **Plugin**: reservado para los interceptores del pipeline de GraphQL de envelop.
  Todavía no hay ninguno.

## Comandos

    bun install                 instalar
    bun run dev                 la app entera en :3000 — web y API en un solo
                                proceso, con recarga en caliente
    bun run demo                la app con datos de ejemplo, base en memoria
    bun run --filter mobile dev Expo
    bun run check               lint + tipos + tests
    bun run schema               regenerar schema.gql
    bun run --filter @gps/api codegen   regenerar tipos del cliente
    docker compose up           todo junto en :3000

## Cómo crear un módulo nuevo

1. Copiar `packages/sistema/` a `packages/<nombre>/`.
2. Cambiar `name` en el `package.json` a `@gps/<nombre>`.
3. Escribir el dominio en `src/dominio/`: modelos, validaciones y decisiones puras con
   nombres del negocio. Si una regla puede decidir sólo con datos recibidos por parámetro,
   vive acá aunque hoy la invoque únicamente el servidor.
4. Escribir en `src/servidor/` la orquestación de efectos, persistencia, esquema y módulo.
   `servicio.ts` declara el contrato y compone las operaciones: no es el destino automático
   de todas las reglas. Separar casos de uso cohesivos o consultas cuando mejora la lectura,
   pero no crear un archivo, una interfaz o un repository por cada método corto.
   Toda operación que escribe registra su evento de auditoría en la misma transacción
   (ver **Auditoría** en las reglas) y su mutation se suma a `ACCIONES_AUDITADAS`.
5. Si otro módulo va a necesitar algo de éste, declararlo en `src/dominio/publico.ts` —
   sólo eso, no la interfaz entera del servicio.
6. Declarar `accesoAlModulo` en `src/dominio/politicas.ts` y pasarlo al objeto `Module`.
   Es obligatorio: el módulo no compila sin decidir quién lo alcanza, y la decisión por
   omisión es `denegado`. `publico` es sólo para lo que tiene que funcionar sin sesión.
7. Declarar las dependencias en `dependencies` del objeto `Module`. `Module<S, D>` tipa
   `dependencies` contra las claves de `D`: un nombre que no esté ahí no compila. Los
   servicios ya construidos de esas dependencias llegan por el segundo parámetro de
   `createServices(core, dependencias)`, no por el contexto.
8. Si el módulo tiene tablas: declararlas en `src/servidor/tablas.ts`, generar la
   migración con `bunx drizzle-kit generate --name <nombre>` parado en el paquete, y
   sumarla a `src/servidor/migraciones.ts`.
9. Agregarlo a la lista de `services/backend/src/modules.ts`.
10. `bun run schema` y commitear el `schema.gql` resultante.

`modules.ts` es el único archivo central que hay que tocar. El `Dockerfile` no:
copia los `package.json` con `COPY --parents packages/*/package.json` (necesita el
frontend `1-labs`), justamente para que un paquete nuevo no lo obligue a nadie a
acordarse. Si alguna vez se vuelve a una lista explícita de `COPY`, este paso vuelve a
la receta.

Ejemplo del final de la cadena: `salidas` —el permiso de salida— depende de `personas`,
`estructura` y `archivos`. Su `/dominio` decide con parámetros (quiénes son los tres
firmantes, qué candidatos hay según las unidades elegidas, qué mensaje se sella) y las
pantallas usan esas mismas funciones; su `/servidor` se parte por caso de uso
(`borradores.ts`, `emision.ts`, `firmas.ts`, `pdf.ts`, `consultas.ts`) y `servicio.ts` es
sólo contrato y composición. El permiso lleva dos huellas: `hashDelPdf` es el sha256 del
archivo emitido —lo que sellan las firmas— y `hashDelContenido` es el hash de
`contenidoDelPermiso`, un texto canónico de lo que el papel dice. La segunda se imprime en
cada hoja y permite verificar el contenido aunque se rediagrame el PDF. El número de
expediente (`SAL-2026-0147`) es una serie corrida por año para toda la diócesis: se reserva
al emitir dentro de una transacción y `UNIQUE (anio, numero)` evita duplicados. Si falla el
PDF, el hueco queda; dos papeles con el mismo número, no. El PDF se queda en `/servidor`
aunque `pdf-lib` sea isomorfo: `/dominio` lo importa el navegador, y un import de valor
entraría al bundle de mobile.

`archivos`, en cambio, **no se parte**: solicitar, confirmar y descargar son orquestación de
efectos sin decisión separable, y quedan en su `servicio.ts`. Es el otro lado de la misma
regla.

Ejemplo real: `afiliacion` depende de `personas` y de `estructura`
(`dependencies: ['personas', 'estructura']`), las dos por lectura nada más —no escribe
ni una persona ni un grupo—. La selección de sus nóminas declarables es una regla pura en
`src/dominio/nominas.ts`; `src/servidor/declaraciones.ts` obtiene los datos y persiste la
foto, y `src/servidor/servicio.ts` compone esas operaciones con las consultas. No todo
hecho de negocio necesita tabla: su calendario (el día de corte del período, las fechas
ordinarias) es un catálogo en `src/dominio/config.ts`, no una tabla, porque cambia
poquísimo y no hace falta consultarlo. También arma la nómina del grupo para bajar:
`src/dominio/nomina.ts` decide qué filas salen y en qué orden, y `src/servidor/pdf.ts`
y `src/servidor/xlsx.ts` sólo la dibujan —`.xlsx` es un ZIP con cinco XML, así que se
escribe a mano en vez de sumar una librería de planillas—. La sirven
`/grupos/:id/nomina.pdf` y `/grupos/:id/nomina.xlsx`, con la política de `personas` y
no la suya: verla es ver el padrón.

## Reglas obligatorias

**Idioma.** El idioma lo decide el dominio, no la capa. Español para lo que nombra
el escultismo y las reglas de negocio (`Persona`, `calcularCuotaDelGrupo`, campos
GraphQL, comentarios, nombres de tests). Inglés para el vocabulario técnico de
industria (`module`, `core`, `index`, `server`, `context`, `config`, `logger`,
`schema`, `repository`, `cache`, `query`) y para los archivos canónicos
(`README.md`, `schema.gql`, `package.json`, `Dockerfile`).

**Portabilidad.** El código bajo `src/` de un módulo (no sólo `src/servidor/`: también
`/dominio`, que se importa desde el navegador) nunca importa `bun:*` ni `node:*`, ni lee
archivos. El código bajo `src/servidor/` además nunca consulta la hora del sistema ni
genera ids al azar. Todo pasa por `Core`. Lo impone Biome por dos vías:
`noRestrictedImports` para los imports, con alcance a todo `src/`, y el plugin
`biome-plugins/portabilidad.grit`, acotado a `src/servidor/`, para lo que no es un
import (`new Date()`, `Date.now()`, `crypto.randomUUID()`) — un `new Date()` suelto pasa
cualquier regla de imports. El plugin sólo prohíbe lo que tiene reemplazo en `Core`: el
reloj es `core.reloj.ahora()` y los ids son `core.nuevoId(prefijo)`. En los tests, los
relojes falsos se fijan en epoch 1970 para que cualquier hora del sistema colada se
distinga de un vistazo en vez de parecer plausible. Si la regla de portabilidad molesta,
la solución es pasar el dato por `Core`, nunca desactivarla. Es lo que va a permitir
correr los módulos dentro del teléfono.

**Fronteras de imports.** `apps/**` no puede importar `*/servidor`. Los módulos tampoco:
el `/servidor` de un módulo es privado —tiene estado y es la implementación— y se llega a
él por el contexto (`ctx.sistema`, `ctx.personas`) o por las dependencias que
`createServices` recibe ya construidas. El `/dominio`, en cambio, **sí** se puede importar
entre módulos: es puro, isomorfo y sin estado, y las apps ya lo importan de todos. Lo que
un módulo le ofrece a los demás se declara en `src/dominio/publico.ts`, y es
deliberadamente más chico que su servicio: es la idea de los *package interfaces* de SAP y
del modificador `global` de Salesforce, y la mitad que importa es que el resto queda
privado. Lo impone Biome, con dos aclaraciones: `@gps/core` es la plomería y no un módulo,
y `packages/demo` está exceptuado incluso para `/servidor`, porque conocer a los otros
módulos para sembrarlos es literalmente su razón de ser.

**`@gps/core` tiene tres puertas, no una.** El índice (`@gps/core`) es plomería de
servidor: `Config`, `Core`, `Module`, `Migracion`, `aplicarMigraciones`,
`ordenarModulos`, `crearServicios`. `@gps/core/graphql` es lo único que depende de
Pothos: `crearBuilder` y `enumCompartido`. `@gps/core/fechas` es lo isomorfo —hoy sólo
`aFechaDeCalendario`—, la única de las tres que un `/dominio` o una app pueden importar.
Están separadas porque el índice arrastra `@pothos/core` (vía `builder.ts`) y
`drizzle-orm` (vía `migraciones.ts`) con imports **de valor**, y las apps importan
`aFechaDeCalendario`: un import de tipo no pesa porque TypeScript lo borra al compilar,
pero uno de valor no se borra, y Metro no hace tree-shaking, así que en mobile entrarían
seguro. Una función isomorfa nueva va a `@gps/core/fechas` o a un subpath propio —nunca
al índice.

**Mobile-first.** Todo se diseña primero a 375px. `sm:` y `md:` sólo agregan en
pantallas grandes, nunca arreglan lo que se rompió en chicas.

**La web angosta y la app son la misma pantalla.** A ancho de teléfono, `apps/web` tiene
que verse igual —o lo más parecido posible— que la pantalla equivalente de `apps/mobile`:
mismo orden de bloques, mismas alturas de fila, mismas píldoras, mismo pie. La mayoría de
la gente entra por la web del teléfono, así que si las dos se separan es un bug de paridad
y se arregla en ambas. La forma la manda el mockup de mobile; escritorio sólo agrega con
`sm:`/`md:`. Cuando toques una pantalla, abrí la otra al lado antes de terminar.

**Piezas de interfaz: mirar `apps/web/src/ui.tsx` antes de escribir markup.** Es la guía
escrita una sola vez —no una librería de propósito general— y ya tiene esto:

| Pieza | Qué es |
| --- | --- |
| `CAMPO` | Clases del input: borde, alto, foco, deshabilitado. |
| `BOTON_PRINCIPAL` | La acción de la pantalla: negra, ancho completo, 48px. |
| `BOTON_SECUNDARIO` | La otra acción: con borde, 44px. También la usa `Bajar`. |
| `BOTON_AL_MARGEN` | Lo infrecuente y lo que no se deshace: chiquito y al final. |
| `FILA` | Fila de lista de 56px. Las de 72px, con dos líneas de dato, las escribe cada pantalla. |
| `Icono` | El único dibujo de la guía: trazos de 1.7 sobre `viewBox` de 24, hereda el color. No hay librería de iconos: un icono nuevo es una constante con sus `d`. Ojo: el `className` **reemplaza** al de por omisión, así que el que pases lleva su propio `size-*`, o el SVG se estira hasta llenar la fila. |
| `CHEVRON` | Los trazos del chevron. Rotado 90° es el que apunta abajo. |
| `Volver` | El camino de vuelta, siempre arriba del título. |
| `Titulo` | El título de la pantalla y su único enlace de salida. |
| `Seccion` | Una sección con su nombre, su contador y su única acción. |
| `Accion` | El enlace negro que abre el formulario de una lista. |
| `Bajar` | Un archivo que arma el servidor: PDF, XLSX, escaneo. Es un `<a>`, no un botón. |
| `Filtros` | Recortes de una misma lista, elegidos de a uno. |
| `Campo` | Un control con su etiqueta arriba y su problema debajo. |
| `Chip` | La píldora de estado, con su texto siempre escrito y el color como refuerzo. |
| `ChipDeRama` | La etiqueta de rama: el punto de color de 8px adentro de un `Chip`. |
| `Etiqueta` | Un `Chip` con una × al lado: un cargo o un equipo que se le puede sacar a alguien. Sin `onQuitar` es un `Chip` a secas. |
| `Falla` / `Aviso` / `Nota` | Salió mal / conviene saberlo / se mira pero no se toca. |
| `Cargando` / `Vacio` | La consulta no volvió / volvió sin nada. |

El color de rama vive aparte, en `apps/web/src/ramas.ts` (`COLOR_DE_RAMA`), escrito entero
y no interpolado, porque Tailwind lee las clases del fuente.

Esa tabla es de web. **Mobile tiene su gemela**, con los mismos nombres y las mismas
decisiones, en `apps/mobile/src/ui.tsx`: el catálogo entero está en
`apps/mobile/README.md`, junto con lo que es distinto por ser un teléfono (el teclado, el
color que no se escribe a mano, la falta de `<select>`). Antes de escribir markup en
mobile, ese README.

Lo que se comparte entre las dos apps son los `/dominio` de los módulos, no la interfaz
—React DOM y React Native no dibujan con las mismas etiquetas—, así que la paridad se
copia a mano y hay que decirlo cuando se rompe. Una pieza que existe en las dos se llama
igual en las dos, aunque el markup sea otro.

**Agregar una pieza nueva es bienvenido**, con una condición: que la misma forma ya esté
escrita en dos pantallas. Lo que aparece una sola vez se queda en su pantalla —una
abstracción con un solo consumidor es deuda, no reuso—. Cuando la segunda aparece, moverla
acá es el cambio más corto, no el más largo: lo que se duplica se arregla dos veces. Y si
al escribir una pantalla ves que una pieza existente casi sirve, preferí estirarla con una
clase al lado (`` `${BOTON_SECUNDARIO} min-h-12` ``) antes que copiar sus clases.

**Autorización.** Tres capas, y las tres están implementadas:

1. **Acceso al módulo.** Cada `Module` declara `accesoAlModulo` —es un campo
   obligatorio de la interfaz, así que un módulo nuevo no compila sin decidirlo— y
   `componerEsquema` se lo cuelga a cada campo raíz que ese módulo registra. Un campo
   raíz sin módulo dueño aborta el arranque en vez de quedar publicado abierto.
2. **Alcance.** `Alcance` es el **primer parámetro obligatorio** de todo camino de
   consulta o escritura iniciado por un usuario. La excepción declarada es el directorio
   de la asociación —el árbol de distritos y grupos, y quién conduce cada grupo—, que
   ve cualquiera con sesión: saber que un grupo existe no es un dato de ese grupo. Sus
   datos —gente, cuenta corriente, salidas— sí van por alcance. Lleva adentro al `Actor`, porque las
   dos preguntas viajan siempre juntas: qué filas se ven y qué puede hacer quien
   pregunta. Los caminos internos —el barrido de Afiliación, el suscriptor de
   Tesorería— no lo reciben y no son alcanzables desde GraphQL.
3. **Políticas por operación y campo** en `src/dominio/politicas.ts`. Son funciones
   puras sobre `Actor` o `Alcance`, las aplica el servidor y las usan las pantallas
   para no ofrecer lo que después se va a rechazar. La interfaz nunca es la barrera.

Alcanzar un grupo **no** es verlo por dentro, y las dos capas del medio son distintas a
propósito. El comisionado tiene los grupos de su distrito en `gruposVisibles` porque
necesita leer los permisos de salida que firma; el padrón de esos grupos no lo ve, y su
cuenta corriente tampoco. Cuando escribas una política de lectura, preguntate cuál de
las dos cosas estás decidiendo: `alcance.gruposVisibles.includes(...)` responde "¿lo
alcanza?", y `tieneRol(alcance.actor, ...)` responde "¿es suyo?".

Un campo denegado **no puede** ser no-nulable en GraphQL: uno que lanza se lleva puesta
la respuesta entera, así que una consulta que mezcla campos de distinto permiso pierde
también lo que sí podía ver. Un campo que se deniega por función se declara nullable y
devuelve `null` —ver `deudasPendientes`—; las escrituras sí lanzan.

`alcanceSinLimites()` existe para la siembra del demo y los tests que no prueban
autorización. No sale de ahí: el alcance de un request se construye siempre con
`estructura.expandirAlcance` a partir del actor real.

**Auditoría: ninguna escritura sin su evento.** Cada vez que agregues o cambies algo que
modifica datos —una mutation, un caso de uso, un camino HTTP, un suscriptor— registrá su
evento con `core.auditoria.registrar(datos, tx)` **dentro de la misma transacción** que
el cambio. No es opcional ni se deja para después: una escritura sin evento es un bug.

- Una edición guarda `cambios` con anterior y nuevo; un alta, anulación, emisión o firma,
  un `resumen` chico que la identifique.
- Nunca argumentos GraphQL enteros, secretos, tokens, URLs privadas, bytes ni trazos de
  firma: sólo referencias (`permisoId`, `archivoId`).
- Una reacción interna lleva `origenInterno`, nunca una persona inventada.
- Un intento sensible rechazado (elevación, recuperación, reasignación) también deja
  evento, como `rechazado`; un error ordinario de formulario, no.
- Toda mutation nueva va a `ACCIONES_AUDITADAS` en `services/backend/src/auditoria.ts`,
  o falla el test del inventario. Y el test de servicio del caso de uso verifica que el
  evento quedó.

El registro es de sólo agregado; lo leen Jefatura y Secretaría de su grupo y el
administrador elevado toda la diócesis. Sin elevación, nadie recibe sus propios eventos;
el filtro está en el servicio y también afecta la exportación. El administrador elevado sí
ve los suyos.

También se auditan las lecturas de datos personales: ficha y nómina, exportaciones, permisos
y PDF, cuentas corrientes y consultas de auditoría; el directorio no. En el servicio dueño,
creá `crearRegistradorDeLecturas(core)` y registrá después de autorizar y antes de devolver
los datos. Si falla el registro, la consulta debe fallar. Pasá sólo actor, recurso, grupo y
metadatos reducidos; nunca los datos leídos. El helper agrupa en memoria por actor, módulo,
acción y entidad durante diez minutos usando `core.reloj`. Los inicios de sesión y las
activaciones registran `sesion.iniciar` con proveedor, plataforma y grupo vigente; una
identidad no vinculada se registra como rechazada, sólo con proveedor y sin actor. Las
revocaciones también llevan el grupo. Detalle en `docs/arquitectura.md`, sección 10.

**Navegación del grupo.** En el teléfono son cinco destinos: Principal, Nómina, Salidas,
Tesorería y Más. Más es una pantalla (`/grupos/:id/mas`) con Plantel y Auditoría, y
queda encendida adentro de ellas. En escritorio la columna los lista directo. Un destino
nuevo del grupo va debajo de Más, no a la barra.

## Autenticación

La identidad interna es una `Persona`: no hay tabla de usuarios ni contraseñas. Se
entra con Google o Apple —Authorization Code con PKCE, `state` y `nonce`, validado con
JOSE— y en entorno demo con un proveedor interno de un clic, que recorre exactamente el
mismo camino. Una persona puede tener varias identidades externas; los correos no se
usan para correlacionar nada.

La sesión es un secreto opaco de 30 días, revocable, del que el servidor guarda sólo el
hash. Los roles **nunca** viajan adentro: se reconstruyen en cada request desde los
cargos y equipos vigentes, y por eso una remoción quita acceso en el pedido siguiente.
Web la lleva en una cookie `HttpOnly`; mobile en `expo-secure-store`, nunca en
AsyncStorage, y la manda como bearer. No hay refresh token: no hace falta, porque cada
request ya consulta la base y `revocarSesion` corta al instante. Lo que sí falta es un
corte por inactividad.

El acceso se activa con un enlace de un solo uso que se comparte a mano, vence a los
siete días y se puede revocar; la pantalla muestra a quién le da acceso antes de
confirmar. Recuperar es lo mismo pero reemplazando una identidad perdida: desactiva la
anterior, vincula la nueva y revoca todas las sesiones, en una transacción.

Hay una única persona administradora designada. Su sesión normal no es global: para
tener alcance global tiene que **reautenticarse** con una identidad ya vinculada, y esa
elevación dura diez minutos, vive en la sesión y se audita entera. Transferir la
administración exige elevación; si la única administradora pierde sus identidades,
`bun run admin asignar --persona <id>` la reemplaza desde el servidor, y no hay mutation
equivalente a propósito.

Los equipos —Secretaría de grupo, Administración diocesana, Tesorería diocesana— son
hechos de `personas`, igual que los cargos, con vigencia y revocación instantánea. No
son roles que alguien asigne a mano en auth.

## Qué NO existe todavía

Límite general de solicitudes, corte de sesión por inactividad, firma con certificado,
`packages/local`, base en el dispositivo. Cada uno tiene su diseño en la spec y llega con su primer
consumidor real. No agregarlos por adelantado.

El bus de eventos ya existe en `Core`: es en proceso, sincrónico y tipado. Afiliación
emite `AfiliacionDeclarada` después de guardar la foto y Tesorería intenta generar el
cargo sin bloquear la declaración; si falla o falta la cuota, la reconciliación manual
recupera la deuda pendiente.

Los datos personales **sí** se corrigen, desde la pantalla de detalle de una persona
(`/grupos/:id/personas/:personaId`): el documento —único— y el responsable opcional
incluidos. Jefatura, Secretaría y el administrador elevado pueden dar de baja o cambiar la
categoría desde hoy. La pertenencia anterior termina la víspera; si empezó hoy queda
anulada. El cambio de categoría conserva los cargos y equipos; la baja termina los de su
grupo y puede revocar invitaciones pendientes. Un dirigente también se pasa de unidad
desde la ficha. El pase de rama de beneficiarios se registra en lote desde
`/grupos/:id/pases`, que propone por edad con `candidatosAlPase`. Para vaciar una unidad,
`/grupos/:id/unidades` ofrece pasar beneficiarios a otra unidad abierta de la misma rama.

El alta busca por documento antes de crear: si no hay pertenencia vigente permite
reincorporar sin duplicar la ficha; si está en otro grupo indica que corresponde un pase.
`personaPorDocumento` sólo muestra nombre, apellido y grupo vigente a jefatura, Secretaría,
Administración diocesana o el administrador elevado. La consulta y las respuestas del alta
que revelan duplicados comparten un límite en memoria de diez por minuto por persona, y se
auditan sin guardar el documento. Lo que sigue sin haber es el pase directo entre grupos
y la edición de un cargo ya cargado. Los cargos **sí**
tienen ámbito: `grupo`, `distrito` y `diocesis`, con comisionado de distrito y jefe
scout diocesano. Un cargo distrital no aparece en ninguna pantalla todavía:
`listarPersonas` filtra los cargos por el grupo, así que el comisionado sólo se ve como
firmante de un permiso.

Los equipos **sí** existen —Secretaría, Administración diocesana y Tesorería diocesana—
y la pantalla de plantel de un grupo administra su jefatura y su Secretaría. Los equipos
diocesanos no tienen pantalla todavía: se administran con las mismas mutations
(`integrarEquipo`, `revocarIntegranteDeEquipo`) desde la API.

**Firma con certificado** (PAdES) no existe: hoy la firma en la app es el dibujo, sellado con
HMAC sobre el hash del PDF, los trazos, el cargo, la persona y la fecha. Cada firma guarda
con qué clave se selló, así que rotar es agregar una clave nueva y apuntar
`CLAVE_DE_SELLO_ACTIVA` a ella; las viejas se quedan para verificar. Retirar una clave exige
re-sellar verificando primero —nunca a ciegas, eso lavaría una firma adulterada— y eso no
está construido. Si una clave se filtra, las firmas selladas con ella dejan de probar nada:
se anula y se re-emite el permiso.

La firma en la app sí exige identidad: la registra quien ocupa el cargo firmante vigente
en el ámbito del permiso, y ni siquiera la elevación firma por otro —sería falsificar una
firma, y es la única política donde `estaElevado` no alcanza—.

La firma en papel **no se verifica**: quien sube el escaneo declara qué cargos lo firmaron.
El respaldo es el escaneo, que va como página anexa del PDF. Registrar quién lo declaró
sigue pendiente.

La pantalla `/grupos/:id/unidades` permite a jefatura y Secretaría abrir, renombrar,
cerrar y reabrir unidades. Cerrar una unidad con pertenencias vigentes se rechaza; al
cerrar un grupo, `GrupoCerrado` termina pertenencias, cargos y Secretaría, y cada unidad
queda cerrada conservando su historia. La primera unidad del grupo se crea desde
`Poner en marcha`; reabrir un grupo no reabre automáticamente sus unidades.

También queda una deuda de paridad: mobile carga la salida con su dirección pero todavía
no permite elegir al dirigente responsable, que sí se elige en la pantalla `Salida` de web.
Una salida creada desde el teléfono se termina de armar en la web. Y **desde mobile no se
puede exportar**: la nómina en PDF y en XLSX sólo se baja desde la web, porque en el
teléfono bajar un archivo es traerlo con la sesión y abrir la hoja de compartir, que todavía
no está.

En la Nómina de web, esos dos formatos cambian de forma con el ancho: en escritorio son dos
botones más en la fila de acciones, y a ancho de teléfono se reemplazan por un solo
"Exportar" que abre una hoja desde abajo —velo con desenfoque, una fila de 64px por formato
con su para qué—, porque apilar cinco botones dejaría la lista abajo de todo. Es la misma
forma que usa el conmutador de rol de la cabecera (`CambioDeRol.tsx`); todavía vive en su
pantalla, y cuando aparezca la segunda se muda a `ui.tsx` como `Hoja`. Ojo con esconderla
con `hidden sm:inline-flex`: `BOTON_SECUNDARIO` ya trae `inline-flex` y gana por orden de
emisión, así que lo que oculta de verdad es la variante `max-sm:hidden`.

La base es SQLite por Drizzle y llega a los módulos por `Core.bd`; las migraciones las
declara cada módulo y las aplica `aplicarMigraciones` al arrancar. Sigue sin haber
Postgres, ni pool, ni réplicas.
