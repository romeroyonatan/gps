## Why

De un chico que está hace seis años en el grupo, el sistema sabe en qué unidades estuvo, pero
no en qué patrulla, ni cuándo tomó su promesa o su segunda clase. Eso vive en los libros de
cada grupo y se pierde cuando cambia la jefatura. Además, la promesa scout se hace una vez en
la vida: si no queda escrita, el grupo al que el chico se muda no tiene cómo saber que ya la
tomó. Y lo que se reconoce —promesas, clases, especialidades— cambia con los reglamentos de
la asociación, así que no puede depender de que alguien cambie el código.

## What Changes

- **Subunidades** en `estructura`: la Seisena de la Manada, la Patrulla de la Tropa, el
  Equipo del Clan. `RAMAS` declara cómo se llama la subunidad de cada rama, como ya declara
  la unidad. Se abren, se cierran, se reabren y se renombran como las unidades, y las
  administran la jefatura y la Secretaría del grupo.
- **Módulo nuevo `trayectoria`**, opcional y al final de la cadena: depende de `personas` y
  `estructura`, y nadie depende de él.
  - **Tramos** `(persona, unidad, subunidad?, desde, hasta?)`: en qué patrulla estuvo y desde
    cuándo. La subunidad es opcional, para poder registrar un período viejo del que no se sabe
    la patrulla.
  - **Catálogo de progresiones** que administra Administración diocesana, sin tocar código:
    hitos como la promesa, las clases o las estrellas, e insignias como las especialidades.
    Cada progresión es de una rama, salvo las que Administración comparte entre varias, como
    el uniforme y la promesa scout. Se renombra y se desactiva; nunca se borra.
  - **Detalle libre** en las progresiones que lo piden: «Especialidad» con «Cocinero». Ahí es
    obligatorio.
  - **Registro de progresiones** de una persona, con fecha. Cada progresión es única por
    persona, y por detalle cuando lo lleva: una sola promesa scout en la vida, una sola
    especialidad de cocinero. Lo cargado se corrige o se anula; no se borra, y lo anulado se
    puede volver a cargar.
  - Las fechas admiten precisión parcial (`2019`, `2019-06`, `2019-06-30`), porque la historia
    vieja se carga de memoria y de los libros.
- **Nada de esto se valida contra el padrón**: un tramo o una progresión pueden no coincidir
  con las pertenencias. Es un registro, no una restricción.
- **Los tramos abiertos se cierran solos** cuando la persona cambia de unidad o deja el grupo.
- **Pantallas**: la trayectoria se suma a la historia de la persona en
  `/grupos/:id/personas/:personaId/historia`; las patrullas, en la pantalla de unidades; y el
  catálogo, en una pantalla de Administración.

## Capabilities

### New Capabilities

- `trayectoria`: la historia scout de una persona —sus tramos en unidades y subunidades y sus
  progresiones— y el catálogo de progresiones.

### Modified Capabilities

- `unidades`: las unidades se subdividen en subunidades.

## Impact

- `packages/estructura`: `RAMAS` suma la subunidad de cada rama; tabla `subunidades` con sus
  períodos; servicio, esquema, `publico.ts` y la política de unidades que ya existe.
- `packages/personas`: evento `CambioDeUnidad`, publicado por la ceremonia, el pase dentro de la
  rama, el cambio de unidad de un dirigente y el cambio de categoría.
- `packages/trayectoria`: módulo nuevo, con su catálogo, sus tablas y su esquema; escucha
  `CambioDeUnidad` y `PertenenciasTerminadas`.
- `packages/demo`: catálogo de ejemplo, patrullas y una historia sembrada con fechas parciales.
- `apps/web` y `apps/mobile`: trayectoria en la historia de la persona, patrullas en la
  pantalla de unidades, catálogo para Administración.
- `schema.gql`, `services/backend/src/modules.ts`, `services/backend/src/auditoria.ts`,
  `docs/arquitectura.md` y `CLAUDE.md`.
- Va después de `administrar-estructura`, `ciclo-de-la-pertenencia`, `pases-entre-grupos` y
  `ficha-de-persona`, de los que toma la pantalla de unidades, los eventos y la historia de la
  persona.
