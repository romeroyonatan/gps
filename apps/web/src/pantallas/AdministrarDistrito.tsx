import {
  useAlcance,
  useCerrarDistrito,
  useCorregirDistrito,
  useDistritos,
  useReabrirDistrito,
} from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import type { FormEvent } from 'react'
import { useLocation } from 'wouter'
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

export function AdministrarDistrito(props: { distritoId: string }) {
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos(puede)
  const distrito = consulta.data?.distritos.find((uno) => uno.id === props.distritoId)
  const corregir = useCorregirDistrito()
  const cerrar = useCerrarDistrito()
  const reabrir = useReabrirDistrito()
  const [, navegar] = useLocation()
  const tieneGruposAbiertos = distrito?.grupos.some((grupo) => !grupo.cerrado) ?? false

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const zona = String(new FormData(evento.currentTarget).get('zona') ?? '')
    corregir.mutate({ distritoId: props.distritoId, zona }, { onSuccess: () => navegar('/') })
  }

  return (
    <>
      <Volver href="/">Estructura</Volver>
      <Titulo>Administrar distrito</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el distrito…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el distrito: {consulta.error.message}</Falla>
      ) : !distrito ? (
        <Vacio>No se encontró ese distrito.</Vacio>
      ) : (
        <div className="mt-5 max-w-xl space-y-5">
          <p className="text-sm text-ink-muted">
            Distrito {distrito.numero} · {distrito.zona}
          </p>
          <form onSubmit={enviar} className="space-y-4">
            <Campo etiqueta="Zona">
              <input
                key={distrito.zona}
                name="zona"
                required
                defaultValue={distrito.zona}
                className={`${CAMPO} min-h-12`}
              />
            </Campo>
            {corregir.error && <Falla>{corregir.error.message}</Falla>}
            <button type="submit" disabled={corregir.isPending} className={BOTON_PRINCIPAL}>
              {corregir.isPending ? 'Guardando…' : 'Corregir zona'}
            </button>
          </form>
          {distrito.cerrado ? (
            <button
              type="button"
              onClick={() =>
                reabrir.mutate({ distritoId: distrito.id }, { onSuccess: () => navegar('/') })
              }
              disabled={reabrir.isPending}
              className={BOTON_SECUNDARIO}
            >
              {reabrir.isPending ? 'Reabriendo…' : 'Reabrir distrito'}
            </button>
          ) : (
            <>
              {tieneGruposAbiertos && (
                <Nota>Para cerrar este distrito, primero cerrá sus grupos abiertos.</Nota>
              )}
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`¿Cerrar el distrito ${distrito.numero}?`)) {
                    cerrar.mutate({ distritoId: distrito.id }, { onSuccess: () => navegar('/') })
                  }
                }}
                disabled={cerrar.isPending || tieneGruposAbiertos}
                className={BOTON_AL_MARGEN}
              >
                Cerrar distrito
              </button>
            </>
          )}
          {cerrar.error && <Falla>{cerrar.error.message}</Falla>}
          {reabrir.error && <Falla>{reabrir.error.message}</Falla>}
        </div>
      )}
    </>
  )
}
