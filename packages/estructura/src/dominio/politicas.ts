import type { AccesoAlModulo, Actor } from '@gps/core'
import { tieneRol } from '@gps/core/roles'

/** El organigrama lo necesita cualquiera que tenga alguna funcion vigente:
 *  sin distrito, grupo y unidad no se puede ni listar personas ni declarar una
 *  nomina. Que filas ve cada uno lo decide el `Alcance`, no esta capa. */
export const accesoAlModulo: AccesoAlModulo = {
  porDefecto: 'denegado',
  permitidos: [
    'dirigente',
    'jefeDeGrupo',
    'secretariaDeGrupo',
    'directorDeGrupo',
    'comisionadoDeDistrito',
    'autoridadDeDistrito',
    'jefeScoutDiocesano',
    'administracionDiocesana',
    'tesoreriaDiocesana',
  ],
}

export function puedeAdministrarEstructura(actor: Actor): boolean {
  return actor.estaElevado || tieneRol(actor, ['administracionDiocesana'], 'diocesis', null)
}

export function puedeAdministrarUnidades(actor: Actor, grupoId: string): boolean {
  return (
    actor.estaElevado || tieneRol(actor, ['jefeDeGrupo', 'secretariaDeGrupo'], 'grupo', grupoId)
  )
}
