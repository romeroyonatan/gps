import { expect, test } from 'bun:test'
import { aplicarMigraciones, type Module } from '@gps/core'
import { migraciones } from '../src/servidor/migraciones'
import { montar } from './montar'

test('la migración completa el distrito de permisos existentes, pero deja los borradores sin distrito', () => {
  const anteriores = migraciones.filter(({ nombre }) => nombre < '0010_distrito-del-permiso')
  const { base, core } = montar({ migracionesDeSalidas: anteriores })
  base.run("INSERT INTO grupos (id, distrito_id) VALUES ('grupo_1', 'distrito_1')")
  const insertar = base.query(
    `INSERT INTO permisos
      (id, grupo_id, estado, lugar, desde, hasta, direccion, localidad, provincia, telefono, creado_en, actualizado_en)
      VALUES (?, 'grupo_1', ?, 'Lugar', '1970-01-01', '1970-01-02', '', '', '', '', 0, 0)`,
  )
  for (const [id, estado] of [
    ['emitido', 'emitido'],
    ['firmado', 'firmado'],
    ['anulado', 'anulado'],
    ['borrador', 'borrador'],
  ] as const) {
    insertar.run(id, estado)
  }

  const modulo: Module<object> = {
    name: 'salidas',
    dependencies: [],
    migraciones,
    createServices: () => ({}),
    accesoAlModulo: { porDefecto: 'denegado', permitidos: [] },
    registerSchema: () => {},
  }
  aplicarMigraciones(core, [modulo])

  expect(
    base
      .query<{ id: string; distrito_id: string | null }, []>(
        'SELECT id, distrito_id FROM permisos ORDER BY id',
      )
      .all(),
  ).toEqual([
    { id: 'anulado', distrito_id: 'distrito_1' },
    { id: 'borrador', distrito_id: null },
    { id: 'emitido', distrito_id: 'distrito_1' },
    { id: 'firmado', distrito_id: 'distrito_1' },
  ])
})
