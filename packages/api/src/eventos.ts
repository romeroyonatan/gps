import { useQuery } from '@tanstack/react-query'
import {
  CrearEventoDocument,
  CrearPermisoDeEventoDocument,
  EmitirActaDocument,
  EventosCompartidosDocument,
  ParticipacionesDeEventoDocument,
  RegistrarAvisoDocument,
} from './generated/graphql'
import { useMutacion, useTransporte } from './proveedor'

export function useEventos() {
  const transporte = useTransporte()
  return useQuery({
    queryKey: ['eventosCompartidos', 'actas'],
    queryFn: () => transporte.ejecutar(EventosCompartidosDocument, {}),
  })
}

export function useParticipacionesDeEvento(eventoId: string, grupoId?: string, habilitada = true) {
  const transporte = useTransporte()
  return useQuery({
    queryKey: ['participacionesDeEvento', eventoId, grupoId ?? null],
    queryFn: () =>
      transporte.ejecutar(ParticipacionesDeEventoDocument, { eventoId, grupoId: grupoId ?? null }),
    enabled: habilitada,
  })
}

export const useEmitirActa = () =>
  useMutacion(EmitirActaDocument, ['eventosCompartidos'], ['permisos'])
export const useCrearEvento = () => useMutacion(CrearEventoDocument, ['eventosCompartidos'])
export const useRegistrarAviso = () =>
  useMutacion(RegistrarAvisoDocument, ['participacionesDeEvento'])
export const useCrearPermisoDeEvento = () => useMutacion(CrearPermisoDeEventoDocument, ['permisos'])
