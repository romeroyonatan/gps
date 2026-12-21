import { useAlcance, useCrearGrupo, useDistritos } from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import type { FormEvent } from 'react'
import { useLocation } from 'wouter'
import { BOTON_PRINCIPAL, CAMPO, Campo, Cargando, Falla, Nota, Titulo, Vacio, Volver } from '../ui'

export function CrearGrupo(props: { distritoId: string }) {
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos()
  const distrito = consulta.data?.distritos.find((uno) => uno.id === props.distritoId)
  const crear = useCrearGrupo()
  const [, navegar] = useLocation()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    crear.mutate(
      {
        numero: Number(datos.get('numero')),
        nombre: String(datos.get('nombre') ?? ''),
        distritoId: props.distritoId,
      },
      { onSuccess: () => navegar('/') },
    )
  }

  return (
    <>
      <Volver href="/">Estructura</Volver>
      <Titulo>Crear grupo</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el distrito…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el distrito: {consulta.error.message}</Falla>
      ) : !distrito || distrito.cerrado ? (
        <Vacio>Elegí un distrito abierto desde Estructura para crear el grupo.</Vacio>
      ) : (
        <form onSubmit={enviar} className="mt-5 max-w-xl space-y-4">
          <p className="text-sm text-ink-muted">
            Distrito {distrito.numero} · {distrito.zona}
          </p>
          <Campo etiqueta="Número">
            <input
              name="numero"
              type="number"
              min="1"
              step="1"
              required
              className={`${CAMPO} min-h-12`}
            />
          </Campo>
          <Campo etiqueta="Nombre">
            <input name="nombre" required className={`${CAMPO} min-h-12`} />
          </Campo>
          {crear.error && <Falla>{crear.error.message}</Falla>}
          <button type="submit" disabled={crear.isPending} className={BOTON_PRINCIPAL}>
            {crear.isPending ? 'Creando…' : 'Crear grupo vacío'}
          </button>
        </form>
      )}
    </>
  )
}
