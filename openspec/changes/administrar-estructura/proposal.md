## Why

La estructura de la diócesis —distritos, grupos y unidades— sólo se puede cargar sembrando
datos: no hay pantallas ni mutations para crear un grupo, cerrarlo, reabrirlo o pasarlo de
distrito. Cuando un grupo cierra, su gente sigue figurando en él y sigue entrando en las
declaraciones de afiliación. Y como el grupo guarda sólo su distrito actual, mudarlo
reescribiría la historia: los reportes de cobranza y los firmantes de los permisos ya
emitidos pasarían al distrito nuevo.

## What Changes

- **Administración diocesana administra el árbol**: crea distritos y grupos, los cierra y
  los reabre, corrige la zona de un distrito y el nombre de un grupo, y pasa un grupo de un
  distrito a otro. Los números no se editan. El comisionado de distrito no participa por
  ahora.
- **Abrir y cerrar dejan historia**: distritos, grupos y unidades conservan cada período de
  apertura, y reabrir recupera la misma entidad en vez de crear otra.
- **Crear con el número de un grupo cerrado** ofrece reabrirlo. **Crear una unidad con el
  nombre de una cerrada** de la misma rama y grupo ofrece reabrirla.
  **BREAKING**: hoy se acepta crear una unidad nueva con el nombre de una cerrada.
- **Un grupo nace vacío** y Administración lo pone en marcha: abre la primera unidad,
  designa la primera jefatura —creándole la ficha si no existe— y puede emitirle el enlace
  de activación.
- **Desde ahí el grupo se autogestiona**: su jefatura y su Secretaría abren, cierran,
  reabren y renombran sus unidades.
- **Cerrar una unidad exige que no tenga gente** con pertenencia vigente.
- **Cerrar un grupo** termina las pertenencias de su gente, sus cargos de grupo y su
  Secretaría, con la víspera como último día y conservando el historial; cierra sus
  unidades, anula sus permisos de salida no firmados y revoca las invitaciones pendientes de
  quienes se quedan sin ninguna función. Reabrirlo no devuelve a nadie: ofrece
  reabrir sus unidades de a una. Esto salda la deuda conocida de que cerrar un grupo no
  cerraba las pertenencias.
- **Cerrar un distrito** exige que no tenga grupos abiertos y termina el cargo de su
  comisionado.
- **El distrito de un grupo tiene historia**: el pase de distrito rige desde el día en que se
  confirma. Un permiso conserva el distrito que tenía al emitirse, y el reporte de cobranza
  atribuye cada hecho al distrito del grupo en su fecha.

## Capabilities

### New Capabilities

- `distritos-y-grupos`: el ciclo de vida de distritos y grupos —crear, cerrar, reabrir,
  corregir, pasar de distrito—, su puesta en marcha y la historia de qué distrito tuvo cada
  grupo.

### Modified Capabilities

- `unidades`: las administra el grupo; cerrar exige que estén vacías; se reabren y se
  renombran; un nombre de una unidad cerrada ya no se puede reusar para otra.
- `cargos`: los cargos de grupo terminan con la pertenencia al grupo y el de comisionado con
  el cierre de su distrito.
- `salidas`: el comisionado que firma es el del distrito del grupo al emitir, y cerrar el
  grupo anula sus permisos no firmados.
- `tesoreria`: el reporte de cobranza atribuye cada hecho al distrito del grupo en su fecha.
- `invitaciones-y-recuperacion`: Administración diocesana puede invitar a la primera
  jefatura de un grupo, y el cierre de un grupo revoca las invitaciones pendientes de quienes
  se quedan sin función.

## Impact

- `packages/estructura`: tablas de períodos y de distrito por fecha, migraciones, servicio,
  mutations, `politicas.ts` y eventos de cierre en `publico.ts`.
- `packages/personas`: reacción al cierre de un grupo y de un distrito; alta de la primera
  jefatura por Administración.
- `packages/salidas`: distrito guardado al emitir, migración y reacción al cierre.
- `packages/tesoreria`: atribución por fecha en el reporte.
- `packages/auth`: política de invitación para la primera jefatura y revocación al cerrar un
  grupo.
- `packages/afiliacion`: `gruposAbiertosEn` con reaperturas.
- `apps/web` y `apps/mobile`: administración de la estructura, puesta en marcha de un grupo y
  administración de unidades.
- `packages/demo`, `schema.gql`, `services/backend/src/auditoria.ts`, `CLAUDE.md` y
  `docs/arquitectura.md`.
