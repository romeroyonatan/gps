import type { SQLQueryBindings } from 'bun:sqlite'
import { expect, test } from 'bun:test'
import { alcanceSinLimites } from '@gps/core'
import { migraciones } from '../src/servidor/migraciones'
import { alcanceDelFirmante, montar, permisoConGente } from './montar'

test('migrar desde antes de los eventos conserva el PDF y las tres firmas', async () => {
  const origen = montar()
  const alcance = alcanceSinLimites()
  const permiso = await permisoConGente(origen.servicio)
  await origen.servicio.emitir(alcance, permiso.id)
  for (const cargo of ['jefeDeGrupo', 'director', 'comisionadoDeDistrito'] as const) {
    await origen.servicio.firmarEnApp(alcanceDelFirmante(cargo), permiso.id, cargo, {
      trazos: [
        [
          [0.2, 0.2],
          [0.6, 0.6],
        ],
      ],
    })
  }
  const pdf = await origen.servicio.pdfDelPermiso(alcance, permiso.id)
  const anterior = montar({
    migracionesDeSalidas: migraciones.filter(({ nombre }) => nombre <= '0005_una-reemision'),
  })
  // Copiar solo columnas del esquema anterior, como un expediente de esa versión.
  for (const tabla of [
    'archivos',
    'permisos',
    'unidades_del_permiso',
    'participantes',
    'participantes_emitidos',
    'firmas',
  ]) {
    const columnas = anterior.base.query<{ name: string }, []>(`PRAGMA table_info(${tabla})`).all()
    const nombres = columnas.map(({ name }) => name).join(', ')
    const valores = columnas.map(() => '?').join(', ')
    const insertar = anterior.base.query(`INSERT INTO ${tabla} (${nombres}) VALUES (${valores})`)
    for (const fila of origen.base.query(`SELECT ${nombres} FROM ${tabla}`).values()) {
      insertar.run(...(fila as SQLQueryBindings[]))
    }
  }

  const migrada = montar({ base: anterior.base })
  for (const [clave, bytes] of origen.guardados) migrada.guardados.set(clave, bytes)
  expect(await migrada.servicio.obtenerPermiso(alcance, permiso.id)).toMatchObject({
    estado: 'firmado',
    participacionId: null,
    recorrido: null,
  })
  const firmas = await migrada.servicio.estadoDeLasFirmas(alcance, permiso.id)
  expect(firmas.map(({ verificada }) => verificada)).toEqual([true, true, true])
  expect(await migrada.servicio.pdfDelPermiso(alcance, permiso.id)).toEqual(pdf)
})
