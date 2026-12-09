import type { Core, DatosDeAuditoria } from './core'

const VENTANA_DE_LECTURAS = 10 * 60 * 1000

/** Agrupa lecturas repetidas del mismo actor y recurso durante diez minutos. */
export function crearRegistradorDeLecturas(core: Pick<Core, 'auditoria' | 'reloj'>) {
  const registradas = new Map<string, number>()

  return (datos: DatosDeAuditoria): void => {
    const ahora = core.reloj.ahora().getTime()
    const clave = JSON.stringify([
      datos.actorPersonaId,
      datos.modulo,
      datos.accion,
      datos.entidadTipo ?? null,
      datos.entidadId ?? null,
    ])
    const ultima = registradas.get(clave)
    if (ultima !== undefined && ahora - ultima < VENTANA_DE_LECTURAS) return

    core.auditoria.registrar(datos)
    registradas.set(clave, ahora)
  }
}
