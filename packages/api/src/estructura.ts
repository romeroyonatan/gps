import { useQuery } from '@tanstack/react-query'
import {
  AbrirUnidadDocument,
  CerrarDistritoDocument,
  CerrarGrupoDocument,
  CorregirDistritoDocument,
  CorregirGrupoDocument,
  CrearDistritoDocument,
  CrearGrupoDocument,
  DistritosDocument,
  type DistritosQuery,
  PasarGrupoDeDistritoDocument,
  ReabrirDistritoDocument,
  ReabrirGrupoDocument,
  ReabrirUnidadDocument,
  RenombrarUnidadDocument,
  UnidadesCerradasDocument,
  type UnidadesCerradasQuery,
} from './generated/graphql'
import { useMutacion, useTransporte } from './proveedor'

export type Distrito = DistritosQuery['distritos'][number]
export type Grupo = Distrito['grupos'][number]
export type Unidad = UnidadesCerradasQuery['unidadesCerradas'][number]

export function useDistritos(incluirCerrados = false) {
  const transporte = useTransporte()
  return useQuery({
    queryKey: ['distritos', incluirCerrados],
    queryFn: () => transporte.ejecutar(DistritosDocument, { incluirCerrados }),
  })
}

export const useCrearDistrito = () => useMutacion(CrearDistritoDocument, ['distritos'])
export const useCerrarDistrito = () => useMutacion(CerrarDistritoDocument, ['distritos'])
export const useReabrirDistrito = () => useMutacion(ReabrirDistritoDocument, ['distritos'])
export const useCorregirDistrito = () => useMutacion(CorregirDistritoDocument, ['distritos'])
export const useCrearGrupo = () => useMutacion(CrearGrupoDocument, ['distritos'])
export const useCerrarGrupo = () => useMutacion(CerrarGrupoDocument, ['distritos'])
export const useReabrirGrupo = () => useMutacion(ReabrirGrupoDocument, ['distritos'])
export const useCorregirGrupo = () => useMutacion(CorregirGrupoDocument, ['distritos'])
export const usePasarGrupoDeDistrito = () =>
  useMutacion(PasarGrupoDeDistritoDocument, ['distritos'])
export const useAbrirUnidad = () =>
  useMutacion(AbrirUnidadDocument, ['distritos'], ['unidadesCerradas'])
export const useReabrirUnidad = () =>
  useMutacion(ReabrirUnidadDocument, ['distritos'], ['unidadesCerradas'])
export const useRenombrarUnidad = () =>
  useMutacion(RenombrarUnidadDocument, ['distritos'], ['unidadesCerradas'])

export function useUnidadesCerradas(grupoId: string, habilitada = true) {
  const transporte = useTransporte()
  return useQuery({
    queryKey: ['unidadesCerradas', grupoId],
    queryFn: () => transporte.ejecutar(UnidadesCerradasDocument, { grupoId }),
    enabled: habilitada,
  })
}

/** Un grupo y su distrito, buscados en el árbol que ya está en caché. Seis
 *  pantallas hacían este mismo cruce a mano y en dos redacciones distintas
 *  —`find`+`some` para el distrito, `flatMap`+`find` para el grupo—, que es
 *  una sola pregunta escrita de dos formas.
 *
 *  Reusa la consulta del árbol en vez de estrenar `grupo(id)`: TanStack Query
 *  ya la tiene porque venís del directorio, y de paso trae el distrito, que es
 *  lo que hace falta para saber quién es el comisionado. Son quince grupos; el
 *  día que dejen de entrar en una consulta se agrega `grupo(id)` y se arregla
 *  acá y en ningún otro lado. */
export function useGrupo(grupoId: string): {
  grupo: Grupo | undefined
  distrito: Distrito | undefined
  isPending: boolean
  error: Error | null
} {
  const consulta = useDistritos()
  const distrito = consulta.data?.distritos.find((candidato) =>
    candidato.grupos.some((grupo) => grupo.id === grupoId),
  )
  return {
    grupo: distrito?.grupos.find((candidato) => candidato.id === grupoId),
    distrito,
    isPending: consulta.isPending,
    error: consulta.error,
  }
}
