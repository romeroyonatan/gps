import {
  useAlcance,
  useCerrarGrupo,
  useCorregirGrupo,
  useDistritos,
  useJefesDeGrupos,
  usePasarGrupoDeDistrito,
  useReabrirGrupo,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { type FormEvent, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { EnlaceDeActivacion } from '../componentes/EnlaceDeActivacion'
import {
  BOTON_AL_MARGEN,
  BOTON_PRINCIPAL,
  BOTON_SECUNDARIO,
  CAMPO,
  Campo,
  Cargando,
  Falla,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../ui'

export function AdministrarGrupo(props: { grupoId: string }) {
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos(puede)
  const distrito = consulta.data?.distritos.find((uno) =>
    uno.grupos.some((grupo) => grupo.id === props.grupoId),
  )
  const grupo = distrito?.grupos.find((uno) => uno.id === props.grupoId)
  const jefes = useJefesDeGrupos(
    puede && grupo && !grupo.cerrado ? [grupo.id] : [],
    aFechaDeCalendario(new Date()),
  )
  const corregir = useCorregirGrupo()
  const pasar = usePasarGrupoDeDistrito()
  const cerrar = useCerrarGrupo()
  const reabrir = useReabrirGrupo()
  const [, navegar] = useLocation()
  const [destino, setDestino] = useState<string | null>(null)
  const destinos = consulta.data?.distritos.filter((uno) => !uno.cerrado) ?? []

  function corregirNombre(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const nombre = String(new FormData(evento.currentTarget).get('nombre') ?? '')
    corregir.mutate({ grupoId: props.grupoId, nombre }, { onSuccess: () => navegar('/') })
  }

  function pasarDeDistrito(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!destino) return
    pasar.mutate({ grupoId: props.grupoId, distritoId: destino }, { onSuccess: () => navegar('/') })
  }

  return (
    <>
      <Volver href="/">Estructura</Volver>
      <Titulo>Administrar grupo</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el grupo…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el grupo: {consulta.error.message}</Falla>
      ) : !grupo || !distrito ? (
        <Vacio>No se encontró ese grupo.</Vacio>
      ) : (
        <div className="mt-5 max-w-xl space-y-5">
          <p className="text-sm text-ink-muted">
            Grupo {grupo.numero} · {grupo.nombre} · Distrito {distrito.numero} · {distrito.zona}
          </p>
          {!grupo.cerrado && (
            <section className="space-y-2 border-t border-line pt-4">
              <h3 className="text-lg font-bold">Acceso de la jefatura</h3>
              {jefes.isPending ? (
                <Cargando>Consultando la jefatura…</Cargando>
              ) : jefes.error ? (
                <Falla>No se pudo consultar la jefatura: {jefes.error.message}</Falla>
              ) : jefes.data?.jefesDeGrupos.length ? (
                jefes.data.jefesDeGrupos.map((jefe) => (
                  <div key={jefe.personaId}>
                    <p className="text-sm text-ink-muted">
                      {jefe.nombres} {jefe.apellidos}
                    </p>
                    <EnlaceDeActivacion personaId={jefe.personaId} nombre={jefe.nombres} />
                  </div>
                ))
              ) : (
                <>
                  <p className="text-sm text-ink-muted">
                    El grupo todavía no tiene jefatura vigente.
                  </p>
                  <Link href={`/grupos/${grupo.id}/puesta-en-marcha`} className={BOTON_SECUNDARIO}>
                    Poner en marcha
                  </Link>
                </>
              )}
            </section>
          )}
          <form onSubmit={corregirNombre} className="space-y-4">
            <Campo etiqueta="Nombre">
              <input
                key={grupo.nombre}
                name="nombre"
                required
                defaultValue={grupo.nombre}
                className={`${CAMPO} min-h-12`}
              />
            </Campo>
            {corregir.error && <Falla>{corregir.error.message}</Falla>}
            <button type="submit" disabled={corregir.isPending} className={BOTON_PRINCIPAL}>
              {corregir.isPending ? 'Guardando…' : 'Corregir nombre'}
            </button>
          </form>

          {!grupo.cerrado && destinos.length > 1 && (
            <form onSubmit={pasarDeDistrito} className="space-y-4 border-t border-line pt-4">
              <Campo etiqueta="Distrito">
                <select
                  value={destino ?? distrito.id}
                  onChange={(evento) => setDestino(evento.target.value)}
                  className={`${CAMPO} min-h-12`}
                >
                  {destinos.map((uno) => (
                    <option key={uno.id} value={uno.id}>
                      Distrito {uno.numero} · {uno.zona}
                    </option>
                  ))}
                </select>
              </Campo>
              {pasar.error && <Falla>{pasar.error.message}</Falla>}
              <button
                type="submit"
                disabled={pasar.isPending || (destino ?? distrito.id) === distrito.id}
                className={BOTON_SECUNDARIO}
              >
                {pasar.isPending ? 'Pasando…' : 'Pasar de distrito'}
              </button>
            </form>
          )}

          {grupo.cerrado ? (
            distrito.cerrado ? (
              <Nota>Reabrí primero el distrito para poder reabrir este grupo.</Nota>
            ) : (
              <button
                type="button"
                onClick={() =>
                  reabrir.mutate({ grupoId: grupo.id }, { onSuccess: () => navegar('/') })
                }
                disabled={reabrir.isPending}
                className={BOTON_SECUNDARIO}
              >
                {reabrir.isPending ? 'Reabriendo…' : 'Reabrir grupo'}
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `¿Cerrar el grupo Nº${grupo.numero}? Se terminarán las pertenencias y los cargos, se cerrarán sus unidades y se anularán los permisos pendientes.`,
                  )
                ) {
                  cerrar.mutate({ grupoId: grupo.id }, { onSuccess: () => navegar('/') })
                }
              }}
              disabled={cerrar.isPending}
              className={BOTON_AL_MARGEN}
            >
              Cerrar grupo
            </button>
          )}
          {cerrar.error && <Falla>{cerrar.error.message}</Falla>}
          {reabrir.error && <Falla>{reabrir.error.message}</Falla>}
        </div>
      )}
    </>
  )
}
