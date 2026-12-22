## Why

Hoy una pertenencia sólo nace con el alta y sólo cambia con el pase de unidad. No hay forma
de registrar que alguien dejó el grupo, así que quien ya no viene sigue en la nómina y el
grupo sigue pagando su afiliación. Tampoco se puede cambiar de categoría fuera del pase del
Clan, mover beneficiarios entre unidades de la misma rama para cerrar una, ni volver a
incorporar a alguien que ya estuvo: su documento choca con su propia ficha y el alta falla.

## What Changes

- **Baja de una persona**: la registran la jefatura o la Secretaría del grupo. Rige desde el
  día en que se registra: la pertenencia termina la víspera, y con ella sus cargos de grupo
  y su Secretaría. Queda todo en el historial.
- **Cambio de categoría**, en las dos direcciones entre beneficiario, dirigente y adherente,
  desde el día en que se registra. Si la categoría nueva tiene unidad, se elige; un adherente
  queda sin unidad. Los cargos y la Secretaría se conservan: la persona sigue en el grupo.
- **Pase dentro de la misma rama**: uno o varios beneficiarios pasan a otra unidad de su rama
  en el grupo, todos o ninguno. Es lo que permite vaciar una unidad para cerrarla.
- **Reincorporación por documento**: si el alta encuentra el documento de alguien sin
  pertenencia vigente, ofrece reincorporarlo reutilizando su ficha. Si está en otro grupo,
  avisa que corresponde un pase.
- **Búsqueda por documento con límite**, para jefatura, Secretaría y Administración diocesana:
  diez resultados solicitados por minuto por persona, contando también el estado de un
  documento duplicado en el alta. Ambos caminos que revelan datos se auditan. Muestra sólo
  nombre, apellido y grupo actual. La reutiliza después el pase entre grupos.
- **Responsable** opcional en la ficha: el nombre de la madre, el padre o el tutor.
- **BREAKING**: un documento ya cargado deja de rechazar el alta y pasa a ofrecer la
  reincorporación o el pase.

## Capabilities

### New Capabilities

- `pertenencia`: cómo empieza, cambia y termina la pertenencia de una persona a un grupo, sin
  la unidad: baja, cambio de categoría, reincorporación y búsqueda por documento.

### Modified Capabilities

- `unidades`: los beneficiarios pueden pasar a otra unidad de su misma rama.
- `personas`: la ficha suma el responsable, que se ve y se corrige con los demás datos.

## Impact

- `packages/personas`: dominio (reglas de baja, de cambio de categoría, del pase en la misma
  rama y de reincorporación), tabla `personas` con `responsable`, migración, servicio, esquema,
  el límite de búsquedas en memoria, y publicación de `PertenenciasTerminadas` también desde
  la baja.
- `apps/web` y `apps/mobile`: baja y cambio de categoría desde la ficha, pase en la misma rama
  desde la pantalla de unidades, reincorporación en el alta, responsable en los datos.
- `packages/demo`, `schema.gql`, `services/backend/src/auditoria.ts`, `CLAUDE.md`.
- Depende de `administrar-estructura`: el evento `PertenenciasTerminadas` y la regla de que
  los cargos de grupo exigen pertenecer al grupo.
