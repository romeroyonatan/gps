import { useInvitar } from '@gps/api'
import { useState } from 'react'
import { Aviso, Falla } from '../ui'

/** Emite el enlace de un solo uso y lo comparte: la web puede usar Share API o copiarlo. */
export function EnlaceDeActivacion(props: { personaId: string; nombre: string }) {
  const invitar = useInvitar()
  const devuelta = invitar.data?.invitar.url ?? null
  const url = devuelta?.startsWith('/') ? `${window.location.origin}${devuelta}` : devuelta
  const [copiado, setCopiado] = useState(false)

  const compartir = async () => {
    if (!url) return
    const texto = `Activá tu acceso a GPS: ${url}`
    if (navigator.share) {
      await navigator.share({ text: texto }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(url)
    setCopiado(true)
  }

  if (!url) {
    return (
      <>
        <button
          type="button"
          onClick={() => invitar.mutate({ personaId: props.personaId, tipo: 'activacion' })}
          disabled={invitar.isPending}
          className="min-h-9 text-label font-medium text-ink-muted hover:text-ink disabled:opacity-40"
        >
          {invitar.isPending ? 'Generando…' : 'Generar enlace de acceso'}
        </button>
        {invitar.error && <Falla>{invitar.error.message}</Falla>}
      </>
    )
  }

  return (
    <Aviso>
      Este enlace le da acceso a {props.nombre} y se ve una sola vez. Vence en siete días.
      <span className="mt-1.5 block break-all">{url}</span>
      <button
        type="button"
        onClick={compartir}
        className="mt-2 block min-h-9 font-semibold underline"
      >
        {copiado ? 'Copiado' : 'Compartir'}
      </button>
    </Aviso>
  )
}
