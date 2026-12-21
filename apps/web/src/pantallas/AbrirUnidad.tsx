import { ErrorDeApi, useAbrirUnidad, useActor, useGrupo } from '@gps/api'
import {
  puedeAdministrarUnidades,
  RAMAS,
  type Rama,
  type SexoDeUnidad,
} from '@gps/estructura/dominio'
import { type FormEvent, useState } from 'react'
import { useLocation } from 'wouter'
import { BOTON_PRINCIPAL, CAMPO, Campo, Cargando, Falla, Nota, Titulo, Vacio, Volver } from '../ui'

const SEXOS: readonly { id: SexoDeUnidad; nombre: string }[] = [
  { id: 'masculina', nombre: 'Masculina' },
  { id: 'femenina', nombre: 'Femenina' },
  { id: 'mixta', nombre: 'Mixta' },
]

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export function AbrirUnidad(props: { grupoId: string }) {
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, props.grupoId)
  const { grupo, isPending, error } = useGrupo(props.grupoId)
  const abrir = useAbrirUnidad()
  const [, navegar] = useLocation()
  const [rama, setRama] = useState<Rama>('lobatos')
  const [sexo, setSexo] = useState<SexoDeUnidad>('mixta')

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const nombre = String(new FormData(evento.currentTarget).get('nombre') ?? '')
    abrir.mutate(
      { grupoId: props.grupoId, rama, sexo, nombre },
      { onSuccess: () => navegar(`/grupos/${props.grupoId}/unidades`) },
    )
  }

  return (
    <>
      <Volver href={`/grupos/${props.grupoId}/unidades`}>Unidades</Volver>
      <Titulo>Abrir una unidad</Titulo>
      {!puede ? (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      ) : isPending ? (
        <Cargando>Consultando el grupo…</Cargando>
      ) : error ? (
        <Falla>No se pudo consultar el grupo: {mensajeDe(error)}</Falla>
      ) : !grupo ? (
        <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
      ) : (
        <form onSubmit={enviar} className="mt-5 max-w-xl space-y-4">
          <p className="text-sm text-ink-muted">
            Grupo {grupo.numero} · {grupo.nombre}
          </p>
          <Campo etiqueta="Rama">
            <select
              name="rama"
              defaultValue="lobatos"
              onChange={(evento) => setRama(evento.target.value as Rama)}
              className={`${CAMPO} min-h-12`}
            >
              {RAMAS.map((una) => (
                <option key={una.id} value={una.id}>
                  {una.nombre} · {una.unidad}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Sexo de la unidad">
            <select
              name="sexo"
              defaultValue="mixta"
              onChange={(evento) => setSexo(evento.target.value as SexoDeUnidad)}
              className={`${CAMPO} min-h-12`}
            >
              {SEXOS.map((uno) => (
                <option key={uno.id} value={uno.id}>
                  {uno.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Nombre propio">
            <input
              name="nombre"
              required
              placeholder="Ej. San Jorge"
              className={`${CAMPO} min-h-12`}
            />
          </Campo>
          {abrir.error && <Falla>{mensajeDe(abrir.error)}</Falla>}
          <button type="submit" disabled={abrir.isPending} className={BOTON_PRINCIPAL}>
            {abrir.isPending ? 'Abriendo…' : 'Abrir unidad'}
          </button>
        </form>
      )}
    </>
  )
}
