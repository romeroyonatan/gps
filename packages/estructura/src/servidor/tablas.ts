import { integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import type { SexoDeUnidad } from '../dominio/modelos'
import type { Rama } from '../dominio/ramas'

// Se esparce en cada tabla en vez de abstraerse: Drizzle necesita las columnas
// declaradas literalmente para poder inferir los tipos de las filas.
const marcas = {
  creadoEn: integer('creado_en', { mode: 'timestamp_ms' }).notNull(),
  actualizadoEn: integer('actualizado_en', { mode: 'timestamp_ms' }).notNull(),
}

// El numero es la clave natural: identifica al distrito para la asociacion.
// Va como UNIQUE y no como primaria, porque las claves naturales cambian -un
// distrito se renumera al partirse- y eso arrastraria cada foreign key.
export const distritos = sqliteTable('distritos', {
  id: text('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  zona: text('zona').notNull(),
  cerradoEn: integer('cerrado_en', { mode: 'timestamp_ms' }),
  ...marcas,
})

/** El numero de grupo es unico en toda la diocesis, no dentro del distrito:
 *  identifica al grupo por si solo. Si un grupo cerrado alguna vez reusa su
 *  numero, la salida es marcarlo cerrado e indice parcial, no sacar el UNIQUE. */
export const grupos = sqliteTable('grupos', {
  id: text('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  nombre: text('nombre').notNull(),
  distritoId: text('distrito_id')
    .notNull()
    .references(() => distritos.id),
  cerradoEn: integer('cerrado_en', { mode: 'timestamp_ms' }),
  ...marcas,
})

export const periodosDeDistrito = sqliteTable(
  'periodos_de_distrito',
  {
    distritoId: text('distrito_id')
      .notNull()
      .references(() => distritos.id),
    desde: text('desde').notNull(),
    hasta: text('hasta'),
  },
  (tabla) => [uniqueIndex('periodo_distrito_desde').on(tabla.distritoId, tabla.desde)],
)

export const periodosDeGrupo = sqliteTable(
  'periodos_de_grupo',
  {
    grupoId: text('grupo_id')
      .notNull()
      .references(() => grupos.id),
    desde: text('desde').notNull(),
    hasta: text('hasta'),
  },
  (tabla) => [uniqueIndex('periodo_grupo_desde').on(tabla.grupoId, tabla.desde)],
)

/** Conserva el distrito al que perteneció cada grupo; el vigente también está
 *  en grupos.distrito_id para las consultas del directorio. */
export const distritosDeGrupo = sqliteTable(
  'distritos_de_grupo',
  {
    grupoId: text('grupo_id')
      .notNull()
      .references(() => grupos.id),
    distritoId: text('distrito_id')
      .notNull()
      .references(() => distritos.id),
    desde: text('desde').notNull(),
    hasta: text('hasta'),
  },
  (tabla) => [uniqueIndex('distrito_de_grupo_desde').on(tabla.grupoId, tabla.desde)],
)

/** Las unidades de cada grupo: la Manada, las dos Tropas, el Clan. Reemplaza a
 *  `ramas_del_grupo`, cuya clave primaria (grupo, rama) hacia imposible que un
 *  grupo tuviera dos tropas scout. El nombre queda ocupado por la misma unidad
 *  cuando cierra, que se reabre en vez de duplicarse. */
export const unidades = sqliteTable(
  'unidades',
  {
    id: text('id').primaryKey(),
    grupoId: text('grupo_id')
      .notNull()
      .references(() => grupos.id),
    rama: text('rama').$type<Rama>().notNull(),
    sexo: text('sexo').$type<SexoDeUnidad>().notNull(),
    nombre: text('nombre').notNull(),
    cerradaEn: integer('cerrada_en', { mode: 'timestamp_ms' }),
    ...marcas,
  },
  (tabla) => [
    uniqueIndex('unidad_por_grupo_rama_nombre').on(tabla.grupoId, tabla.rama, tabla.nombre),
  ],
)

export const periodosDeUnidad = sqliteTable(
  'periodos_de_unidad',
  {
    unidadId: text('unidad_id')
      .notNull()
      .references(() => unidades.id),
    desde: text('desde').notNull(),
    hasta: text('hasta'),
  },
  (tabla) => [uniqueIndex('periodo_unidad_desde').on(tabla.unidadId, tabla.desde)],
)
