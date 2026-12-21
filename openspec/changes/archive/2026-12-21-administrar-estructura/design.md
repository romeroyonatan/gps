## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- `estructura` guarda `cerradoEn` en distritos y grupos, `cerradaEn` en unidades, y un solo
  `distritoId` por grupo. No conoce a las personas: `personas` depende de `estructura` y no
  al revés. `salidas` y `tesoreria` dependen de los dos.
- `gruposAbiertosEn(fecha)` deriva la apertura de `cerradoEn`, contando el día del cierre como
  abierto. Afiliación lo usa para no declarar grupos cerrados.
- El índice de unidades es `UNIQUE (grupo, rama, nombre) WHERE cerrada_en IS NULL`.
- `salidas` calcula el comisionado con `grupo.distritoId` en cada consulta. `tesoreria` arma
  el reporte con el distrito actual de cada grupo.
- El bus de `Core` es en proceso y asíncrono, y las transacciones de SQLite son sincrónicas:
  una transacción no puede esperar a otro módulo. Hay un precedente: afiliación publica
  después de guardar, tesorería reacciona, y una falla va al log.

## Goals / Non-Goals

**Goals:**
- Que abrir, cerrar, reabrir y mudar no reescriban la historia de nadie.
- Que cerrar un grupo deje de contar a su gente en todos los módulos.

**Non-Goals:**
- Baja, cambio de categoría y pase en la misma rama: change `ciclo-de-la-pertenencia`. Hasta
  entonces, una unidad con beneficiarios no se puede vaciar para cerrarla.
- Pases entre grupos: change `pases-entre-grupos`. Mientras no exista, la primera jefatura no
  puede ser alguien de otro grupo.
- Avisos en la bandeja por el cierre: change `notificaciones`.
- El comisionado de distrito administrando la estructura.

## Decisions

**Los períodos de apertura son tablas propias; `cerradoEn` sigue siendo el estado actual.**
`periodos_de_distrito`, `periodos_de_grupo` y `periodos_de_unidad`, con `desde` y `hasta` de
calendario (`aaaa-mm-dd`), se escriben en la misma transacción que el cambio de estado. Los
índices parciales y las consultas de lo abierto siguen leyendo `cerrado_en`, que es barato y
ya está en todos lados. `gruposAbiertosEn` pasa a leer los períodos. Alternativa descartada:
derivar todo de una tabla de eventos de apertura y cierre, que obliga a recorrerla en cada
consulta de lo abierto.

Para reconstruir el escenario histórico, la siembra de `demo` puede dar una `fechaDeApertura`
explícita al servicio privado de estructura. Sólo se admite en entorno `demo`, debe ser una
fecha real no futura y no se expone por GraphQL; `creadoEn` sigue usando el reloj de Core.

Se conserva la regla vigente: el día del cierre el grupo todavía cuenta como abierto. Las
pertenencias, en cambio, terminan la víspera, así que ese día ya no hay gente para declarar.

**El distrito por fecha es otra tabla: `distritos_de_grupo (grupo, distrito, desde, hasta)`.**
`grupos.distrito_id` se queda como el distrito actual y se actualiza en la misma transacción
del pase. El tramo viejo cierra la víspera y el nuevo empieza el día de la confirmación,
igual que las pertenencias. `publico.ts` suma la consulta del historial para que `tesoreria`
y `salidas` pregunten por fecha.

**El cierre cruza módulos por eventos.** `estructura` cierra el grupo y sus unidades en una
transacción y después publica `GrupoCerrado { grupoId, fecha }`:
- `personas` termina la víspera las pertenencias, los cargos de grupo y la Secretaría.
- `salidas` anula sus permisos en borrador y en emitido.
De la misma forma, `DistritoCerrado` hace que `personas` termine el cargo del comisionado.

Las invitaciones se revocan en un segundo paso: después de su transacción, `personas` publica
`PertenenciasTerminadas { personaIds, fecha }`, y `auth` revoca las invitaciones pendientes de
quienes ya no tienen ninguna función vigente. Va encadenado y no colgado de `GrupoCerrado`
porque el bus corre los handlers en paralelo: `auth` preguntaría por las funciones antes de
que `personas` terminara de cerrarlas. El mismo evento le va a servir a la baja de
`ciclo-de-la-pertenencia`.
Cada reacción es idempotente, registra su auditoría con `origenInterno` y, si falla, deja el
error en el log sin deshacer el cierre.

Alternativa descartada: una sola transacción sobre las tablas de los tres módulos. Obligaría
a `estructura` a conocer a `personas` y a `salidas`, o a que un módulo escriba en tablas
ajenas, y las dos cosas rompen las fronteras. El cierre deja de alcanzar el grupo en el acto
—`expandirAlcance` sólo devuelve grupos abiertos—, así que una reacción fallida no expone a
nadie. Lo que queda mal se nota en las pantallas y se corrige reintentando la reacción.

**Cerrar una unidad lo resuelve `personas`.** Que la unidad no tenga gente es un dato de
`personas`. La mutation `cerrarUnidad` vive en su esquema: comprueba que no haya pertenencias
vigentes y llama a `estructura.cerrarUnidad`, que pasa a `publico.ts`. Abrir, reabrir y
renombrar siguen en `estructura`, que tiene todo lo que necesita para decidir.

**La puesta en marcha también es de `personas`.** Una sola operación —`ponerEnMarcha`— abre la
primera unidad, crea o reutiliza la ficha, crea la pertenencia de dirigente y el cargo de
jefatura. Comprueba que el grupo no tenga jefe vigente, que es un dato de `personas`. Abre la
unidad con `estructura.abrirUnidad` antes de su propia transacción: si lo demás falla, queda
una unidad abierta sin gente, que no rompe nada y se reutiliza al reintentar. Una persona con
pertenencia vigente en otro grupo se rechaza.

**Las políticas de estructura se escriben en `estructura/dominio/politicas.ts`.**
`puedeAdministrarEstructura` vale para Administración diocesana y para el administrador
elevado. La regla de jefatura y Secretaría para las unidades se escribe ahí sobre `tieneRol`,
duplicando una línea de `personas`, por la misma razón que en `trayectoria`: importarla
armaría un ciclo entre paquetes.

**`auth` acepta la invitación de Administración a un jefe de grupo vigente.** Es una línea más
en la política de emisión: Administración diocesana puede invitar a quien ocupa hoy un cargo
de jefatura de grupo. No hace falta marcar cuál fue la "primera".

**El nombre de una unidad cerrada queda ocupado: el índice deja de ser parcial.** Pasa a
`UNIQUE (grupo, rama, nombre)`. Renombrar y abrir chocan contra cerradas y abiertas por igual,
y el mensaje del servicio ofrece reabrir la cerrada.

**El permiso guarda su distrito al emitirse.** `permisos.distrito_id` se escribe en `emitir` y
`firmantesRequeridos` lo usa cuando está. Un borrador sigue usando el distrito actual del
grupo, que es el que va a quedar al emitirlo.

**El reporte resuelve el distrito por fecha en `/dominio`.** `armarReporteDeCobranza` recibe el
historial de distritos y busca el tramo de cada declaración y cada movimiento. El conteo de
grupos de la diócesis sale de un conjunto de ids, no de sumar distritos.

**La administración de estructura separa listas y formularios.** Estructura conserva el
directorio. Crear distrito tiene pantalla propia y entrada secundaria; cada distrito abierto
ofrece iniciar la creación de grupo con el distrito fijado y visible como contexto. Las
pantallas de administración de distrito y grupo reúnen las correcciones y los pases de su
entidad, fuera de las filas del directorio. La de grupo también permite emitir el enlace de
activación para su jefatura vigente: no queda limitado al instante posterior a la puesta en
marcha, así se puede generar si se omitió o venció el enlace inicial. Se comparte a mano;
no se envía correo. En Unidades, abrir y renombrar también tienen pantalla propia; cerrar y
reabrir siguen como acciones puntuales en la lista. Web y mobile conservan esta forma sin
compartir markup. Se descarta expandir formularios dentro de listas: además de separar
entidades, el alta de grupos es más frecuente que la de distritos.

## Risks / Trade-offs

- [Una reacción al cierre falla y quedan pertenencias abiertas en un grupo cerrado] → el
  grupo ya no se alcanza ni se declara; el error queda en el log y la reacción se reintenta
  sin efectos dobles.
- [Ya hay unidades con nombre repetido entre una cerrada y una abierta] → la migración
  renombra las cerradas repetidas agregando su año de cierre, antes de crear el índice nuevo.
- [Cerrar y reabrir un grupo el mismo día deja dos períodos que se tocan] → reabrir el mismo
  día del cierre se rechaza.
- [La mutation de cerrar una unidad vive en otro módulo que las demás de unidades] → es el
  costo de que `estructura` no conozca a las personas; queda dicho en el comentario de la
  mutation.

## Migration Plan

1. `estructura`: crear las tablas de períodos y de distrito por fecha. Sembrarlas desde
   `creado_en` y `cerrado_en` de cada fila, y desde el `distrito_id` actual de cada grupo.
2. `estructura`: renombrar las unidades cerradas con nombre repetido y reemplazar el índice
   parcial por el completo.
3. `salidas`: agregar `distrito_id` a `permisos` y completarlo con el distrito actual del grupo
   en los emitidos, firmados y anulados.

Las tres se aplican al arrancar, como todas. Volver atrás exige revertir el código y conservar
las tablas nuevas, que no molestan a la versión anterior. El índice de unidades vuelve a ser
parcial con una migración inversa.
