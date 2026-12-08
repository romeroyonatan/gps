import {
  type EventosCompartidosQuery,
  useActor,
  useCrearEvento,
  useCrearPermisoDeEvento,
  useDistritos,
  useEventos,
  useGrupo,
  useParticipacionesDeEvento,
  usePermisos,
  useRegistrarAviso,
} from '@gps/api'
import { puedeAdministrarPermisosDelGrupo, puedeOrganizar } from '@gps/salidas/dominio'
import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import {
  BOTON_PRINCIPAL,
  BOTON_SECUNDARIO,
  CAMPO,
  Campo,
  Cargando,
  Chip,
  Falla,
  Titulo,
  Vacio,
} from '../ui'

type Evento = EventosCompartidosQuery['eventosCompartidos'][number]

import { Actas } from './Actas'

function Ficha({
  evento,
  grupoId,
  organiza,
}: {
  evento: Evento
  grupoId?: string
  organiza: boolean
}) {
  const [, navegar] = useLocation()
  const directorio = useDistritos()
  const consulta = useParticipacionesDeEvento(evento.id, grupoId, !!grupoId || organiza)
  const permisos = usePermisos(grupoId ?? '', !!grupoId)
  const aviso = useRegistrarAviso()
  const crear = useCrearPermisoDeEvento()
  const estados = consulta.data?.participacionesDeEvento ?? []
  const propio = estados.find((estado) => estado.grupoId === grupoId)
  const permiso = permisos.data?.permisos.find(
    (uno) => propio && uno.participacionId === propio.id && uno.estado !== 'anulado',
  )
  const anterior = permisos.data?.permisos.find(
    (uno) => propio && uno.participacionId === propio.id,
  )
  const grupos = directorio.data?.distritos.flatMap(({ grupos }) => grupos) ?? []
  const error = consulta.error ?? permisos.error ?? aviso.error ?? crear.error
  return (
    <section className="space-y-2 rounded-lg border border-line p-4">
      <h2 className="break-words text-lg font-semibold">{evento.nombre}</h2>
      <p className="text-sm text-ink-muted">
        {evento.distritoId ? 'Evento distrital' : 'Evento diocesano'} · {evento.desde} a{' '}
        {evento.hasta}
      </p>
      <p className="break-words text-sm">
        {evento.lugar} · {evento.direccion}, {evento.localidad}, {evento.provincia}
      </p>
      <p className="break-words text-sm">
        Responsable del evento: {evento.responsableGeneral} · {evento.telefono}
      </p>
      {evento.recorrido && (
        <p className="whitespace-pre-wrap break-words text-sm">Recorrido: {evento.recorrido}</p>
      )}
      {grupoId && consulta.isSuccess && (
        <div className="flex flex-wrap items-center gap-2">
          <Chip tono={propio?.va ? 'ok' : 'neutro'}>
            {propio?.va ? 'Avisó que va' : 'No participa'}
          </Chip>
          <Chip tono={propio?.permisoFirmado ? 'ok' : 'neutro'}>
            {propio?.permisoFirmado ? 'Permiso firmado' : 'Sin permiso firmado'}
          </Chip>
          <button
            type="button"
            className={BOTON_SECUNDARIO}
            disabled={aviso.isPending}
            onClick={() => aviso.mutate({ eventoId: evento.id, grupoId, va: !propio?.va })}
          >
            {propio?.va ? 'Retirar aviso' : 'Avisar que vamos'}
          </button>
          {(permiso ?? anterior) ? (
            <Link
              className={BOTON_SECUNDARIO}
              href={`/grupos/${grupoId}/salidas/${(permiso ?? anterior)?.id}`}
            >
              Ver permiso
            </Link>
          ) : (
            propio?.va &&
            permisos.isSuccess && (
              <button
                type="button"
                className={BOTON_SECUNDARIO}
                disabled={crear.isPending}
                onClick={() =>
                  crear.mutate(
                    { grupoId, participacionId: propio.id },
                    {
                      onSuccess: ({ crearPermisoDeEvento }) =>
                        navegar(`/grupos/${grupoId}/salidas/${crearPermisoDeEvento.id}`),
                    },
                  )
                }
              >
                Preparar permiso
              </button>
            )
          )}
        </div>
      )}
      {organiza && !grupoId && consulta.isSuccess && (
        <div className="border-t border-line pt-2">
          <h3 className="text-sm font-semibold">Participación de los grupos</h3>
          {estados.length === 0 && <p className="text-sm text-ink-muted">Todavía no hay avisos.</p>}
          {estados.map((estado) => (
            <p key={estado.id} className="break-words py-1 text-sm">
              {grupos.find(({ id }) => id === estado.grupoId)?.nombre ?? estado.grupoId}:{' '}
              {estado.va ? 'Avisó que va' : 'No participa'} ·{' '}
              {estado.permisoFirmado ? 'Permiso firmado' : 'Sin permiso firmado'}
            </p>
          ))}
        </div>
      )}
      <Actas
        actas={evento.actas}
        {...(organiza
          ? {
              edicion: {
                ambito: 'evento',
                recursoId: evento.id,
                sede: evento,
                recorrido: evento.recorrido ?? null,
              },
            }
          : {})}
      />
      {error && <Falla>{error.message}</Falla>}
    </section>
  )
}

export function Eventos({ grupoId }: { grupoId?: string }) {
  const actor = useActor()
  const { distrito } = useGrupo(grupoId ?? '')
  const directorio = useDistritos()
  const consulta = useEventos()
  const crear = useCrearEvento()
  const [ambito, elegirAmbito] = useState<string | undefined>()
  const ambitos = [{ id: '', zona: 'Diócesis' }, ...(directorio.data?.distritos ?? [])].filter(
    ({ id }) => actor && puedeOrganizar(actor, id || null),
  )
  const administra = !!grupoId && !!actor && puedeAdministrarPermisosDelGrupo(actor, grupoId)
  const visibles = (consulta.data?.eventosCompartidos ?? []).filter(
    (evento) => !grupoId || evento.distritoId === null || evento.distritoId === distrito?.id,
  )
  return (
    <>
      <Titulo>{ambito === undefined ? 'Eventos' : 'Nuevo evento'}</Titulo>
      {ambito !== undefined ? (
        <form
          className="mt-4 max-w-lg space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const valor = (clave: string) => String(form.get(clave) ?? '')
            crear.mutate(
              {
                distritoId: ambito || null,
                nombre: valor('nombre'),
                sede: {
                  lugar: valor('lugar'),
                  direccion: valor('direccion'),
                  localidad: valor('localidad'),
                  provincia: valor('provincia'),
                },
                telefono: valor('telefono'),
                responsableGeneral: valor('responsableGeneral'),
                desde: valor('desde'),
                hasta: valor('hasta'),
                recorrido: valor('recorrido'),
              },
              { onSuccess: () => elegirAmbito(undefined) },
            )
          }}
        >
          <p className="text-sm">{ambitos.find(({ id }) => id === ambito)?.zona}</p>
          {CAMPOS.map(([id, etiqueta]) => (
            <Campo key={id} etiqueta={etiqueta}>
              <input
                className={`${CAMPO} h-12`}
                name={id}
                required={id !== 'recorrido'}
                type={id === 'desde' || id === 'hasta' ? 'date' : 'text'}
              />
            </Campo>
          ))}
          {crear.error && <Falla>{crear.error.message}</Falla>}
          <button type="submit" className={BOTON_PRINCIPAL} disabled={crear.isPending}>
            Crear evento
          </button>
          <button
            type="button"
            className={BOTON_SECUNDARIO}
            onClick={() => elegirAmbito(undefined)}
          >
            Volver a eventos
          </button>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          {!grupoId &&
            ambitos.map(({ id, zona }) => (
              <button
                type="button"
                key={id}
                className={BOTON_SECUNDARIO}
                onClick={() => {
                  crear.reset()
                  elegirAmbito(id)
                }}
              >
                Nuevo evento · {zona}
              </button>
            ))}
          {consulta.isPending && <Cargando>Consultando eventos…</Cargando>}
          {consulta.error && <Falla>{consulta.error.message}</Falla>}
          {consulta.isSuccess && visibles.length === 0 && (
            <Vacio>No hay eventos para mostrar.</Vacio>
          )}
          {visibles.map((evento) => (
            <Ficha
              key={evento.id}
              evento={evento}
              {...(administra ? { grupoId } : {})}
              organiza={!grupoId && !!actor && puedeOrganizar(actor, evento.distritoId ?? null)}
            />
          ))}
        </div>
      )}
    </>
  )
}

const CAMPOS = [
  ['nombre', 'Nombre'],
  ['lugar', 'Lugar'],
  ['direccion', 'Dirección'],
  ['localidad', 'Localidad'],
  ['provincia', 'Provincia'],
  ['telefono', 'Teléfono'],
  ['responsableGeneral', 'Responsable del evento'],
  ['desde', 'Desde'],
  ['hasta', 'Hasta'],
  ['recorrido', 'Recorrido (opcional)'],
] as const
