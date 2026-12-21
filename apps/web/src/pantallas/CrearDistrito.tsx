import { useAlcance, useCrearDistrito } from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import type { FormEvent } from 'react'
import { useLocation } from 'wouter'
import { BOTON_PRINCIPAL, CAMPO, Campo, Falla, Nota, Titulo, Volver } from '../ui'

export function CrearDistrito() {
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const crear = useCrearDistrito()
  const [, navegar] = useLocation()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    crear.mutate(
      { numero: Number(datos.get('numero')), zona: String(datos.get('zona') ?? '') },
      { onSuccess: () => navegar('/') },
    )
  }

  return (
    <>
      <Volver href="/">Estructura</Volver>
      <Titulo>Crear distrito</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : (
        <form onSubmit={enviar} className="mt-5 max-w-xl space-y-4">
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
          <Campo etiqueta="Zona">
            <input name="zona" required className={`${CAMPO} min-h-12`} />
          </Campo>
          {crear.error && <Falla>{crear.error.message}</Falla>}
          <button type="submit" disabled={crear.isPending} className={BOTON_PRINCIPAL}>
            {crear.isPending ? 'Creando…' : 'Crear distrito'}
          </button>
        </form>
      )}
    </>
  )
}
