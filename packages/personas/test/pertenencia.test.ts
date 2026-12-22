import { describe, expect, test } from 'bun:test'
import { estaAnulada, validarBaja, validarCambioDeCategoria } from '../src/dominio/pertenencia'
import { estaVigente } from '../src/dominio/vinculos'

const hoy = new Date('1970-01-02T12:00:00')
const vigente = {
  grupoId: 'grupo',
  categoria: 'activo' as const,
  desde: '1970-01-02',
  hasta: null,
}
const anulada = { ...vigente, hasta: '1970-01-01' }
const adherente = { categoria: 'adherente' as const, unidadId: null }
const unidades = [{ id: 'manada' }]

describe('baja y cambio de categoría', () => {
  test('una pertenencia que empezó hoy se puede dar de baja o cambiar', () => {
    expect(validarBaja(vigente, 'grupo', hoy)).toEqual([])
    expect(validarCambioDeCategoria(vigente, 'grupo', adherente, unidades, hoy)).toEqual([])
  })

  test.each([null, anulada, { ...vigente, desde: '1970-01-03' }, { ...vigente, grupoId: 'otro' }])(
    'rechaza una pertenencia que no está vigente en el grupo: %j',
    (pertenencia) => {
      expect(validarBaja(pertenencia, 'grupo', hoy)[0]?.campo).toBe('pertenencia')
      expect(
        validarCambioDeCategoria(pertenencia, 'grupo', adherente, unidades, hoy)[0]?.campo,
      ).toBe('pertenencia')
    },
  )

  test('el intervalo al revés se distingue de uno que duró un día', () => {
    expect(estaAnulada(anulada)).toBe(true)
    expect(estaVigente(anulada, hoy)).toBe(false)
    expect(estaVigente(anulada, new Date('1970-01-01T12:00:00'))).toBe(false)
    expect(estaAnulada({ ...vigente, hasta: vigente.desde })).toBe(false)
    expect(estaAnulada(vigente)).toBe(false)
  })

  test('no se cambia a la misma categoría', () => {
    const destino = { categoria: vigente.categoria, unidadId: 'manada' }
    expect(validarCambioDeCategoria(vigente, 'grupo', destino, unidades, hoy)[0]?.campo).toBe(
      'categoria',
    )
  })

  test.each([
    { categoria: 'beneficiario', unidadId: null },
    { categoria: 'beneficiario', unidadId: 'cerrada' },
    { categoria: 'adherente', unidadId: 'manada' },
  ] as const)('la unidad tiene que corresponder a la categoría: %j', (destino) => {
    expect(validarCambioDeCategoria(vigente, 'grupo', destino, unidades, hoy)[0]?.campo).toBe(
      'unidad',
    )
  })
})
