## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- `estructura` tiene `Grupo > Unidad`, con `RAMAS` declarando el tipo de unidad de cada rama.
  Con `administrar-estructura`, las unidades se cierran, se reabren y se renombran, guardan sus
  períodos, y el nombre de una cerrada queda reservado. La política de unidades para jefatura
  y Secretaría ya está escrita en `estructura`.
- `personas` guarda la historia de unidades con fecha exacta, y con los cambios anteriores
  publica `PertenenciasTerminadas` cuando una pertenencia termina por baja, cierre o pase entre
  grupos.
- Con `ficha-de-persona`, la historia de la persona vive en
  `/grupos/:id/personas/:personaId/historia`.
- El bus de `Core` es en proceso, y una reacción fallida va al log sin deshacer lo anterior.

## Goals / Non-Goals

**Goals:**
- Reconstruir la historia de un chico que está hace años en el grupo, con los datos
  incompletos que hay.
- Que la promesa tomada una vez no se pueda volver a tomar, ni siquiera en otro grupo.
- Que el catálogo lo mantenga la asociación, sin depender de un cambio de código.

**Non-Goals:**
- Carga en lote de progresiones (la ceremonia de promesas).
- Que los dirigentes de la rama carguen la progresión de su unidad: por ahora, jefatura y
  Secretaría.
- Calcular cuál es la próxima progresión de alguien, o exigir un orden.
- Validar la trayectoria contra el padrón, o deducir una de la otra.

## Decisions

**Las subunidades van en `estructura`, no en `trayectoria`.** El tipo está reglamentado
—Seisena, Patrulla, Equipo—, así que es estructura de la asociación y no un dato del legajo.
`RAMAS` suma `subunidad: string | null`, junto a `unidad`, y Castores queda en `null` hasta
que se confirme. Siguen las reglas de las unidades: períodos de apertura, nombre reservado
entre abiertas y cerradas de la misma unidad, y reabrir en vez de crear de nuevo.
`estructura` sigue sin conocer a las personas: sabe que la Patrulla Jaguar existe, y quién
está adentro lo sabe `trayectoria`.

**El catálogo es una tabla, no código.** `progresiones` guarda el nombre vigente, si pide
detalle y si está activa; `ramas_de_progresion` guarda sus ramas. Una progresión compartida
entre ramas, como la promesa scout, es una sola fila con varias ramas, así que la unicidad por
persona sale sola. Lo administra Administración diocesana con una política en
`trayectoria/dominio/politicas.ts`, la misma regla que `puedeAdministrarEstructura`. El
catálogo nace vacío: no hay un reglamento único escrito para sembrar, y lo carga
Administración. El demo siembra uno de ejemplo. Alternativa descartada: el catálogo en el
código, que pone a cada cambio de reglamento detrás de un deploy.

**Hitos e insignias son un solo catálogo.** Lo que los distinguía —una vez en la vida, o
muchas con nombre libre— queda dicho por la regla de unicidad y por el detalle: la promesa no
pide detalle y es única, la especialidad pide detalle y es única por detalle. Un tipo aparte
sólo sumaría una columna que la pantalla no necesita para decidir nada.

**Cada carga guarda el nombre que tenía la progresión.** `progresiones_de_persona` guarda la
progresión, el detalle tal como se escribió, el detalle normalizado —minúsculas, espacios
recortados y colapsados—, la fecha parcial, el nombre de la progresión al cargar y `anulada_en`.
El `UNIQUE (persona, progresion, detalle_normalizado) WHERE anulada_en IS NULL` es la regla de
no repetir, con `''` como detalle de las que no lo piden. Renombrar la progresión no toca lo
cargado. La normalización es una función pura en `trayectoria/dominio`, para que la pantalla
avise antes de mandar.

**Corregir y anular, nunca borrar.** Corregir cambia la fecha o el detalle y guarda el anterior
en la auditoría. Anular marca `anulada_en`, deja la fila y libera la regla de no repetir. Los
tramos funcionan igual.

**Las fechas parciales son texto `aaaa`, `aaaa-mm` o `aaaa-mm-dd`.** Ordenan igual como texto
que en el tiempo, así que la línea de tiempo ordena sin parsear nada. La validación y la
comparación son funciones puras en `trayectoria/dominio/fechas.ts`. No van a
`@gps/core/fechas` porque hoy tienen un solo consumidor.

**Los tramos se cierran por eventos.** `personas` publica `CambioDeUnidad { personaIds, fecha }`
después del commit de la ceremonia de pases, el pase dentro de la rama, el cambio de unidad de
un dirigente y el cambio de categoría. `trayectoria` escucha ese y `PertenenciasTerminadas`, y
cierra los tramos abiertos con la víspera. Alternativa descartada: derivar la vigencia en cada
consulta —«vale sólo si la unidad es la actual»—, que deja tramos abiertos para siempre en la
base y una regla implícita en cada lectura.

**La trayectoria se suma a la historia de la persona.** La línea de tiempo de
`/historia` mezcla pertenencias, cargos y equipos de `personas` con los tramos y las
progresiones de `trayectoria`, cada uno marcado con lo que es, de lo más nuevo a lo más viejo.
La ficha suma una `Seccion` con la última progresión y cuántas tiene. Las patrullas se arman en
la pantalla de unidades de `administrar-estructura`, porque repartir chicos es un acto de lote.
El catálogo tiene su pantalla para Administración, junto a la administración de la estructura.

## Risks / Trade-offs

- [Dos historias de unidades: la de las pertenencias, exacta, y la de los tramos, cargada a
  mano] → la línea de tiempo las muestra juntas y marca el origen de cada una.
- [Un handler de cierre falla y queda una patrulla abierta en otra unidad] → la pantalla lo
  muestra con un `Aviso` y se cierra a mano.
- [Catálogo vacío al empezar] → la pantalla de carga lo dice y señala a Administración. El demo
  muestra un catálogo completo para tomar de ejemplo.
- [Detalles que no son iguales para la regla, como "Cocina" y "Cocinero"] → se aceptan como
  distintos; la normalización sólo absorbe mayúsculas y espacios.

## Migration Plan

Migraciones nuevas en `estructura` (subunidades y sus períodos) y en `trayectoria` (catálogo,
tramos y progresiones), aplicadas al arrancar. Las tablas nacen vacías y el módulo es opcional.
`modules.ts` suma `trayectoria`.
