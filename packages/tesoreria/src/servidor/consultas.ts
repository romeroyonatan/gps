import { type Alcance, type Core, crearRegistradorDeLecturas } from '@gps/core'
import type { Estructura } from '@gps/estructura/dominio'
import { asc, eq } from 'drizzle-orm'
import type { CuentaDeGrupo, MovimientoDeTesoreria } from '../dominio'
import { puedeLeerCuentaDeGrupo, puedeVerTesoreriaDeLaDiocesis } from '../dominio'
import { movimientosDeTesoreria } from './tablas'

/** Consultas de sólo lectura sobre la cuenta corriente: el detalle de un
 * grupo y el resumen de todos. */
export function crearConsultasDeTesoreria(core: Core, estructura: Estructura) {
  const registrarLectura = crearRegistradorDeLecturas(core)

  async function listarMovimientos(
    alcance: Alcance,
    grupoId: string,
  ): Promise<readonly MovimientoDeTesoreria[]> {
    if (!puedeLeerCuentaDeGrupo(alcance.actor, grupoId)) return []
    registrarLectura({
      actorPersonaId: alcance.actor.personaId,
      modulo: 'tesoreria',
      accion: 'cuenta.consultar',
      grupoId,
      entidadTipo: 'grupo',
      entidadId: grupoId,
    })
    return core.bd
      .select()
      .from(movimientosDeTesoreria)
      .where(eq(movimientosDeTesoreria.grupoId, grupoId))
      .orderBy(
        asc(movimientosDeTesoreria.fecha),
        asc(movimientosDeTesoreria.creadoEn),
        asc(movimientosDeTesoreria.id),
      )
      .all()
  }

  async function listarCuentas(alcance: Alcance): Promise<readonly CuentaDeGrupo[]> {
    // Jefatura y Secretaria ven su propia cuenta en esta misma lista; la
    // diocesis entera solo la ve Tesoreria y quienes le piden cuentas.
    const diocesana = puedeVerTesoreriaDeLaDiocesis(alcance.actor)
    const grupos = (await estructura.listarGrupos()).filter(
      (grupo) => diocesana || puedeLeerCuentaDeGrupo(alcance.actor, grupo.id),
    )
    if (grupos.length === 0) return []
    const grupoUnico = grupos.length === 1 ? grupos[0] : null
    registrarLectura({
      actorPersonaId: alcance.actor.personaId,
      modulo: 'tesoreria',
      accion: 'cuentas.consultar',
      grupoId: grupoUnico?.id ?? null,
      entidadTipo: 'cuentas',
      entidadId: grupoUnico?.id ?? null,
    })
    const saldos = new Map<string, number>()
    for (const movimiento of core.bd.select().from(movimientosDeTesoreria).all()) {
      saldos.set(movimiento.grupoId, (saldos.get(movimiento.grupoId) ?? 0) + movimiento.importe)
    }
    return grupos.map((grupo) => ({
      grupoId: grupo.id,
      numero: grupo.numero,
      nombre: grupo.nombre,
      cerrado: grupo.cerradoEn !== null,
      saldo: saldos.get(grupo.id) ?? 0,
    }))
  }

  return { listarMovimientos, listarCuentas }
}
