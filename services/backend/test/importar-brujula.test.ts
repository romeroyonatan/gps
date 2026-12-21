import { expect, test } from 'bun:test'
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { alcanceSinLimites } from '@gps/core'
import { sql } from 'drizzle-orm'
import { leerCsv } from '../scripts/brujula'
import { importarBrujula } from '../scripts/importar-brujula'
import { crearAlmacenamientoEnMemoria } from '../src/almacenamiento'
import { crearBd } from '../src/bd'
import { componer } from '../src/composicion'
import { crearConversorDeImagenes } from '../src/conversor'
import { crearSellador } from '../src/sellador'

test('lee comas, comillas y saltos dentro de un campo del CSV', () => {
  expect(leerCsv('a,b,c\r\n"a, b","c""d\ne",\r\n', 'prueba.csv')).toEqual([
    ['a', 'b', 'c'],
    ['a, b', 'c"d\ne', ''],
  ])
  expect(() => leerCsv('a,b\r\n1,"no cierra', 'prueba.csv')).toThrow('registro 2')
})

test('importa una foto auditada sin abrir accesos ni convertir casos dudosos en altas', async () => {
  const backup = mkdtempSync(join(tmpdir(), 'gps-importar-'))
  const destino = join(backup, 'salida')
  try {
    writeFileSync(
      join(backup, 'estructura.txt'),
      [
        '(Dto 1) Distrito 1',
        '(7) Grupo Prueba',
        '(E/F) San Nicolás',
        '(70) Otro grupo',
        '(Testing) Testing',
        '(E/F) Grupos Inactivos',
        '(Dto 1) Distrito 1',
        '(2) Grupo sin distrito',
      ].join('\n'),
    )
    const encabezado =
      'Tipo de Documento,Documento,Apellido,Otros Apellidos,Primer Nombre,Otros Nombres,Fecha de Nacimiento,Telefono Personal,Telefono celular,Ciudad,Provincia,Direccion,Dirección (Linea 2),Altura,Departamento,Tipo De Miembro,Estado,Rama,Unidad'
    const persona = (
      dni: string,
      estado: string,
      opciones = { tipo: 'Beneficiario', rama: 'Scout', unidad: 'Mixta', nombre: 'Lucía' },
    ) =>
      [
        'Documento Nacional de Identidad',
        dni,
        'Ejemplo',
        '',
        opciones.nombre,
        '',
        '2009-03-22 00:00:00',
        '',
        '',
        'Lomas',
        'Buenos Aires',
        '"Calle, esquina"',
        '',
        '100',
        '',
        opciones.tipo,
        estado,
        opciones.rama,
        opciones.unidad,
      ].join(',')
    writeFileSync(
      join(backup, '7 Grupo Prueba.csv'),
      `\ufeff${[
        encabezado,
        persona('12.345.678', 'Alta'),
        persona('12345678', 'Baja'),
        persona('23456789', 'Alta'),
        persona('34567890', 'En Licencia'),
        persona('45678901', 'Alta', {
          tipo: 'Director',
          rama: 'Ninguna',
          unidad: '',
          nombre: 'Luis',
        }),
        persona('56789012', 'Alta', {
          tipo: 'Activo',
          rama: 'Todas las Ramas',
          unidad: 'Mixta',
          nombre: 'Luz',
        }),
      ].join('\r\n')}\r\n`,
    )
    writeFileSync(
      join(backup, '70 Otro grupo.csv'),
      `${encabezado}\n${persona('23456789', 'Alta')}`,
    )
    writeFileSync(
      join(backup, '2 Grupo sin distrito.csv'),
      `${encabezado}\n${persona('67890123', 'Alta')}`,
    )

    const simulada = await importarBrujula(backup, '2026-12-12')
    expect(readdirSync(backup)).not.toContain('salida')
    expect(simulada).toMatchObject({ grupos: 2, unidades: 1, personas: 2, filasLeidas: 8 })
    expect(simulada.porResultado).toEqual({
      importable: 2,
      baja_sin_fecha_de_egreso: 1,
      documento_en_conflicto: 2,
      en_licencia: 1,
      unidad_no_determinada: 1,
      grupo_sin_destino: 1,
    })
    const resultado = await importarBrujula(backup, '2026-12-12', destino)
    expect(resultado).toEqual({ ...simulada, destino })
    const ruta = join(destino, 'gps.db')
    expect(statSync(destino).mode & 0o777).toBe(0o700)
    expect(statSync(ruta).mode & 0o777).toBe(0o600)
    const bd = crearBd(ruta)
    const { contexto } = await componer(
      { version: '0.0.0', entorno: 'prueba', puerto: 0, auth: null },
      bd,
      crearSellador({ prueba: 'prueba' }, 'prueba'),
      crearAlmacenamientoEnMemoria(),
      crearConversorDeImagenes(),
    )
    const distritos = await contexto.estructura.listarDistritos(alcanceSinLimites())
    expect(distritos[0]?.grupos.map((g) => g.numero)).toEqual([7, 70])
    expect(
      bd.values(sql`SELECT numero_de_documento, fecha_de_nacimiento, desde, categoria, rama
      FROM personas JOIN pertenencias ON persona_id = personas.id LEFT JOIN unidades ON unidades.id = unidad_id
      ORDER BY numero_de_documento`),
    ).toEqual([
      ['12345678', '2009-03-22', '2026-12-12', 'beneficiario', 'scouts'],
      ['45678901', '2009-03-22', '2026-12-12', 'adherente', null],
    ])
    expect(bd.values(sql`SELECT count(*) FROM cargos`)).toEqual([[0]])
    expect(bd.values(sql`SELECT count(*) FROM identidades_externas`)).toEqual([[0]])
    expect(
      bd.values(
        sql`SELECT count(*) FROM eventos_de_auditoria WHERE origen_interno = 'importacion-brujula'`,
      ),
    ).toEqual([[3]])
    expect(bd.all(sql`PRAGMA foreign_key_check`)).toEqual([])
    const reporte = await Bun.file(join(destino, 'reporte.json')).text()
    expect(reporte).toContain('personaId')
    expect(reporte).not.toContain('12345678')
    expect(reporte).not.toContain('Lucía')
    await expect(importarBrujula(backup, '2026-12-12', destino)).rejects.toThrow('ya existe')
  } finally {
    rmSync(backup, { recursive: true, force: true })
  }
})
