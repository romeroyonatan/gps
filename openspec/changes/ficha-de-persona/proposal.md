## Why

Para encontrar a alguien hay que saber su grupo y recorrer la nómina, y la ficha muestra sólo
el presente: su unidad y sus cargos de hoy. De quien estuvo en otro grupo, cambió de rama o
fue jefe de rama hace tres años, el sistema ya guarda toda la historia —pertenencias y cargos
cerrados, no borrados—, pero ninguna pantalla la muestra.

## What Changes

- **Buscar personas por nombre, apellido o documento** entre todas las que quien busca puede
  ver: las de los grupos cuyo padrón alcanza. Sin acentos ni mayúsculas que importen.
- **Historia en la ficha**: todas las pertenencias de la persona, en cualquier grupo, con su
  unidad, su categoría y sus fechas; todos sus cargos, de cualquier ámbito; y sus equipos. De lo
  más nuevo a lo más viejo, con lo anulado y lo revocado marcado.
- **La historia es de la persona, no del grupo**: quien puede verla hoy en su grupo ve también
  lo que pasó en sus grupos anteriores.
- La búsqueda por documento con datos mínimos, para pedir pases y reincorporar, no cambia: es
  otra consulta y sigue con su límite.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `personas`: se suma la búsqueda dentro de lo que cada uno puede ver y la historia completa
  en la ficha.

## Impact

- `packages/personas`: consultas de búsqueda y de historia, y su esquema.
- `packages/estructura`: `publico.ts` suma los nombres de grupos y unidades por id, incluidos
  los cerrados, para nombrar la historia.
- `apps/web` y `apps/mobile`: buscador de personas y sección de historia en la ficha.
- `packages/demo`, `schema.gql`, `CLAUDE.md` (sale "buscar sin saber el grupo" de lo que no
  existe).
- Conviene después de `ciclo-de-la-pertenencia` y `pases-entre-grupos`, que son los que
  producen historia entre grupos. `trayectoria` suma la progresión a esta misma ficha.
