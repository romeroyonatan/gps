import {
  ErrorDeApi,
  useActor,
  useCerrarUnidad,
  useGrupo,
  useReabrirUnidad,
  useUnidadesCerradas,
} from '@gps/api'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import { Link } from 'wouter'
import {
  Accion,
  BOTON_SECUNDARIO,
  Cargando,
  ChipDeRama,
  Falla,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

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
                        className="min-h-11 text-label font-medium text-danger disabled:opacity-40"
                      >
                        Cerrar unidad
                      </button>
                    </div>
                    {cerrar.error && cerrar.variables?.unidadId === unidad.id && (
                      <Falla>{mensajeDe(cerrar.error)}</Falla>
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
