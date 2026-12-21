import { ErrorDeApi, useActor, useGrupo, useRenombrarUnidad } from '@gps/api'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import type { FormEvent } from 'react'
import { useLocation } from 'wouter'
import { BOTON_PRINCIPAL, CAMPO, Campo, Cargando, Falla, Nota, Titulo, Vacio, Volver } from '../ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export function RenombrarUnidad(props: { grupoId: string; unidadId: string }) {
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, props.grupoId)
  const { grupo, isPending, error } = useGrupo(props.grupoId)
  const unidad = grupo?.unidades.find((una) => una.id === props.unidadId)
  const renombrar = useRenombrarUnidad()
  const [, navegar] = useLocation()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const nombre = String(new FormData(evento.currentTarget).get('nombre') ?? '')
    renombrar.mutate(
      { unidadId: props.unidadId, nombre },
      { onSuccess: () => navegar(`/grupos/${props.grupoId}/unidades`) },
    )
  }

  return (
    <>
      <Volver href={`/grupos/${props.grupoId}/unidades`}>Unidades</Volver>
      <Titulo>Renombrar unidad</Titulo>
      {!puede ? (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      ) : isPending ? (
        <Cargando>Consultando la unidad…</Cargando>
      ) : error ? (
        <Falla>No se pudo consultar la unidad: {mensajeDe(error)}</Falla>
      ) : !unidad ? (
        <Vacio>No se encontró una unidad abierta con esa dirección.</Vacio>
      ) : (
        <form onSubmit={enviar} className="mt-5 max-w-xl space-y-4">
          <p className="text-sm text-ink-muted">
            Grupo {grupo?.numero} · {grupo?.nombre} · {unidad.nombreParaMostrar}
          </p>
          <Campo etiqueta="Nombre propio">
            <input
              key={unidad.nombre}
              name="nombre"
              required
              defaultValue={unidad.nombre}
              className={`${CAMPO} min-h-12`}
            />
          </Campo>
          {renombrar.error && <Falla>{mensajeDe(renombrar.error)}</Falla>}
          <button type="submit" disabled={renombrar.isPending} className={BOTON_PRINCIPAL}>
            {renombrar.isPending ? 'Guardando…' : 'Renombrar unidad'}
          </button>
        </form>
      )}
    </>
  )
}
