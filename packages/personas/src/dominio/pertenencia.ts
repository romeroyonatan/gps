import { type Problema, validarUnidadDeLaCategoria } from './validaciones'
import { estaVigente, type Pertenencia } from './vinculos'

type Periodo = Pick<Pertenencia, 'desde' | 'hasta'>
type VinculoDelGrupo = Periodo & Pick<Pertenencia, 'grupoId'>

export function estaAnulada({ desde, hasta }: Periodo): boolean {
  return hasta !== null && hasta < desde
}

export function validarBaja(
  pertenencia: VinculoDelGrupo | null,
  grupoId: string,
  hoy: Date,
): readonly Problema[] {
  if (!pertenencia || pertenencia.grupoId !== grupoId || !estaVigente(pertenencia, hoy)) {
    return [
      {
        campo: 'pertenencia',
        mensaje: 'La persona no tiene una pertenencia vigente a este grupo.',
      },
    ]
  }
  return []
}

export function validarCambioDeCategoria(
  pertenencia: (VinculoDelGrupo & Pick<Pertenencia, 'categoria'>) | null,
  grupoId: string,
  destino: Pick<Pertenencia, 'categoria' | 'unidadId'>,
  unidadesAbiertas: readonly { id: string }[],
  hoy: Date,
): readonly Problema[] {
  const problemas = validarBaja(pertenencia, grupoId, hoy)
  if (!pertenencia || problemas.length) return problemas
  if (pertenencia.categoria === destino.categoria) {
    return [{ campo: 'categoria', mensaje: 'Elegí una categoría distinta de la actual.' }]
  }
  return validarUnidadDeLaCategoria(destino, unidadesAbiertas)
}
