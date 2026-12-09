## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- `listarPersonas(alcance, grupoId)` es la única consulta de personas, y la nómina filtra en
  memoria con un texto que ya ignora los puntos del documento.
- `puedeVerPersonasDelGrupo` dice quién ve el padrón de un grupo: su jefatura, su Secretaría
  y el administrador elevado. El comisionado y las autoridades diocesanas no.
- Pertenencias, cargos e integrantes de equipo nunca se borran: tienen `desde`, `hasta` y, los
  dos últimos, `revocadoEn`. Con `ciclo-de-la-pertenencia`, una pertenencia con `hasta`
  anterior a `desde` es una anulada.
- `estructura` sólo publica los grupos y las unidades abiertas por id; la historia necesita
  nombrar también los cerrados.

## Goals / Non-Goals

**Goals:**
- Encontrar a alguien en segundos sin saber su grupo, dentro de lo que uno ya puede ver.
- Leer la historia sin que ningún dato nuevo se guarde para eso.

**Non-Goals:**
- Buscar personas sin pertenencia vigente: sólo por documento, con la consulta mínima.
- Que Administración diocesana o el comisionado vean fichas: la regla del padrón no cambia.
- La progresión: la suma `trayectoria`.

## Decisions

**La búsqueda recorre los grupos visibles y filtra en memoria.** El servidor toma los grupos
de `gruposVisibles` donde `puedeVerPersonasDelGrupo` vale, trae sus personas vigentes y filtra
con una normalización pura —minúsculas, sin diacríticos, sin puntos— que va a
`personas/dominio` para que la nómina use la misma. Son unos cientos de personas por grupo, y
casi siempre se busca en uno o dos grupos. El administrador elevado alcanza todos: ahí sí se
filtra en el `WHERE` y se cortan los resultados en cincuenta. Alternativa descartada: una
tabla de búsqueda de texto completo, que es mantenimiento para un volumen que no la necesita.

**La historia se arma en una consulta del servicio, sin tablas nuevas.** Pertenencias, cargos
de cualquier ámbito e integrantes de equipo de la persona, cada uno con su tipo, unidos en una
lista ordenada por fecha en `personas/dominio`, que también decide qué está anulado o
revocado. La autorización es la de la ficha: la vigente de la persona en un grupo que quien
mira puede ver.

**Los nombres salen de `estructura` por id.** `publico.ts` suma `nombresPorId(grupoIds,
unidadIds)`, que incluye cerrados, y la historia los resuelve en una sola llamada. Para los
distritos de los cargos de comisionado alcanza el directorio.

**En la ficha, la historia es una sección más, abajo, con sus últimas cinco filas y un «ver
toda».** La pantalla a 375px sigue mostrando primero lo de hoy. Abre
`/grupos/:id/personas/:personaId/historia`, donde `trayectoria` va a sumar su línea de tiempo.

**El buscador está en la cabecera del directorio,** junto a la búsqueda de grupos, y sólo
aparece si quien mira ve el padrón de algún grupo.

## Risks / Trade-offs

- [El administrador elevado busca en toda la diócesis] → la consulta corta en cincuenta y
  pide afinar.
- [La historia de quien tuvo muchos cargos se alarga] → la ficha muestra cinco y la pantalla
  de historia, todas.

## Migration Plan

Sin migraciones: todo sale de lo que ya se guarda.
