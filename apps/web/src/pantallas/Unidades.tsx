import {
  ErrorDeApi,
  useActor,
  useCerrarUnidad,
  useGrupo,
  usePersonasDelGrupo,
  useReabrirUnidad,
  useRegistrarPases,
  useUnidadesCerradas,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import {
  nombreCompleto,
  type UnidadDelPase,
  unidadesDeLaMismaRama,
  validarPase,
} from '@gps/personas/dominio'
import { useState } from 'react'
import { Link } from 'wouter'
import {
  Accion,
  BOTON_AL_MARGEN,
  BOTON_SECUNDARIO,
  CAMPO,
  Campo,
  Cargando,
  ChipDeRama,
  Falla,
  Filtros,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

function VaciarUnidad({
  grupoId,
  origen,
  unidades,
}: {
  grupoId: string
  origen: UnidadDelPase
  unidades: readonly UnidadDelPase[]
}) {
  const nomina = usePersonasDelGrupo(grupoId)
  const registrar = useRegistrarPases()
  const ahora = new Date()
  const hoy = aFechaDeCalendario(ahora)
  const [fecha, setFecha] = useState(hoy)
  const [destinoId, setDestino] = useState('')
  const [omitidos, setOmitidos] = useState<readonly string[]>([])
  const destinos = unidadesDeLaMismaRama(origen, unidades)
  const destino = destinos.length === 1 ? (destinos[0]?.id ?? '') : destinoId
  const integrantes =
    nomina.data?.personas.filter(({ pertenencia }) => pertenencia.unidadId === origen.id) ?? []
  const beneficiarios = integrantes.filter(
    ({ pertenencia }) => pertenencia.categoria === 'beneficiario',
  )
  const elegidos = beneficiarios.filter(({ id }) => !omitidos.includes(id))
  const solicitudes = elegidos.map(({ id, pertenencia }) => {
    const pase = {
      personaId: id,
      unidadDeOrigenId: origen.id,
      unidadDestinoId: destino,
      categoria: 'beneficiario' as const,
    }
    const problema =
      destino &&
      validarPase(
        pase,
        { ...pertenencia, unidadId: pertenencia.unidadId ?? null },
        fecha,
        unidades,
        ahora,
      )[0]
    return { pase, problema }
  })
  const invalido = solicitudes.find(({ problema }) => problema)?.problema

  if (registrar.isSuccess) return <Nota>Pases registrados. Volvé a intentar cerrar la unidad.</Nota>
  if (nomina.isPending) return <Cargando>Consultando la nómina…</Cargando>
  if (nomina.error) return <Falla>{mensajeDe(nomina.error)}</Falla>

  return (
    <div className="mt-3 space-y-3">
      {integrantes.length !== beneficiarios.length && (
        <Nota>Los dirigentes cambian de unidad desde su ficha.</Nota>
      )}
      {beneficiarios.length > 0 &&
        (destinos.length === 0 ? (
          <Nota>No hay otra unidad abierta de esta rama.</Nota>
        ) : (
          <>
            <p className="text-sm font-semibold">Pasar a otra unidad de la misma rama</p>
            <Filtros
              opciones={destinos.map(({ id, nombre }) => ({ id, etiqueta: nombre }))}
              valor={destino}
              onElegir={setDestino}
            />
            <Campo etiqueta="Fecha del pase">
              <input
                type="date"
                value={fecha}
                max={hoy}
                onChange={(evento) => setFecha(evento.target.value)}
                className={`${CAMPO} h-12`}
              />
            </Campo>
            <ul>
              {beneficiarios.map((persona) => (
                <li key={persona.id}>
                  <label className="flex min-h-12 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="size-5 accent-black"
                      checked={!omitidos.includes(persona.id)}
                      onChange={(evento) =>
                        setOmitidos(
                          evento.target.checked
                            ? omitidos.filter((id) => id !== persona.id)
                            : [...omitidos, persona.id],
                        )
                      }
                    />
                    {nombreCompleto(persona)}
                  </label>
                </li>
              ))}
            </ul>
            {invalido && <Falla>{invalido.mensaje}</Falla>}
            {registrar.error && <Falla>{mensajeDe(registrar.error)}</Falla>}
            <button
              type="button"
              className={`${BOTON_SECUNDARIO} min-h-12 w-full sm:w-auto`}
              disabled={!destino || !solicitudes.length || Boolean(invalido) || registrar.isPending}
              onClick={() =>
                registrar.mutate({ grupoId, fecha, pases: solicitudes.map(({ pase }) => pase) })
              }
            >
              {registrar.isPending ? 'Guardando…' : `Confirmar pase (${solicitudes.length})`}
            </button>
          </>
        ))}
    </div>
  )
}

export function Unidades(props: { grupoId: string }) {
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, props.grupoId)
  const { grupo, isPending: grupoPendiente, error: errorDelGrupo } = useGrupo(props.grupoId)
  const cerradas = useUnidadesCerradas(props.grupoId, puede)
  const cerrar = useCerrarUnidad()
  const reabrir = useReabrirUnidad()
  const errorDeConsulta = errorDelGrupo ?? cerradas.error

  return (
    <>
      <div className="md:hidden">
        <Volver href={`/grupos/${props.grupoId}/mas`}>Más</Volver>
      </div>
      <Titulo acompaña="Cada unidad conserva su historia. Una cerrada se reabre; su nombre no se reutiliza.">
        Unidades
      </Titulo>

      {!puede && (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      )}
      {grupoPendiente && <Cargando>Consultando el grupo…</Cargando>}
      {errorDeConsulta && (
        <Falla>No se pudieron consultar las unidades: {mensajeDe(errorDeConsulta)}</Falla>
      )}

      {!grupo && !grupoPendiente && !errorDeConsulta && (
        <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
      )}

      {puede && grupo && (
        <>
          <div className="mt-5">
            <Accion href={`/grupos/${props.grupoId}/unidades/nueva`}>Abrir una unidad</Accion>
          </div>

          <section className="mt-5">
            <h3 className="text-lg font-bold">Abiertas</h3>
            {grupo.unidades.length === 0 ? (
              <Vacio>El grupo todavía no tiene unidades abiertas.</Vacio>
            ) : (
              <ul className="mt-2">
                {grupo.unidades.map((unidad) => (
                  <li key={unidad.id} className="border-b border-line py-3 first:border-t">
                    <div className="flex items-center gap-2">
                      <ChipDeRama rama={unidad.rama} />
                      <p className="font-semibold">{unidad.nombreParaMostrar}</p>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/grupos/${props.grupoId}/unidades/renombrar/${unidad.id}`}
                        className={BOTON_SECUNDARIO}
                      >
                        Renombrar
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          cerrar.mutate({ grupoId: props.grupoId, unidadId: unidad.id })
                        }
                        disabled={cerrar.isPending}
                        className={BOTON_AL_MARGEN}
                      >
                        Cerrar unidad
                      </button>
                    </div>
                    {cerrar.error && cerrar.variables?.unidadId === unidad.id && (
                      <>
                        <Falla>{mensajeDe(cerrar.error)}</Falla>
                        {cerrar.error instanceof ErrorDeApi &&
                          cerrar.error.codigos.includes('UnidadConPersonas') && (
                            <VaciarUnidad
                              grupoId={props.grupoId}
                              origen={unidad}
                              unidades={grupo.unidades}
                            />
                          )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-5 border-t border-line pt-4">
            <h3 className="text-lg font-bold">Históricas</h3>
            {cerradas.isPending ? (
              <Cargando>Consultando las unidades cerradas…</Cargando>
            ) : cerradas.error ? null : (cerradas.data?.unidadesCerradas.length ?? 0) === 0 ? (
              <Vacio>No hay unidades cerradas para reabrir.</Vacio>
            ) : (
              <ul className="mt-2">
                {cerradas.data?.unidadesCerradas.map((unidad) => (
                  <li key={unidad.id} className="border-b border-line">
                    <div className="flex min-h-14 items-center gap-3 py-2">
                      <ChipDeRama rama={unidad.rama} />
                      <span className="min-w-0 flex-1 font-semibold">
                        {unidad.nombreParaMostrar}
                      </span>
                      <button
                        type="button"
                        onClick={() => reabrir.mutate({ unidadId: unidad.id })}
                        disabled={reabrir.isPending}
                        className={`${BOTON_SECUNDARIO} shrink-0`}
                      >
                        Reabrir
                      </button>
                    </div>
                    {reabrir.error && reabrir.variables?.unidadId === unidad.id && (
                      <Falla>{mensajeDe(reabrir.error)}</Falla>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  )
}
