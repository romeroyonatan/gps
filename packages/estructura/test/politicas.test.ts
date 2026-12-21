import { describe, expect, test } from 'bun:test'
import type { Actor } from '@gps/core'
import { puedeAdministrarEstructura, puedeAdministrarUnidades } from '../src/dominio/politicas'

const actor: Actor = {
  personaId: 'persona_1',
  roles: [],
  esAdministradorDesignado: false,
  estaElevado: false,
}

function actorCon(
  rol: Actor['roles'][number]['rol'],
  tipo: 'grupo' | 'distrito' | 'diocesis',
  id: string | null,
): Actor {
  return { ...actor, roles: [{ rol, ambito: { tipo, id } }] }
}

describe('puedeAdministrarUnidades', () => {
  test('permite a la jefatura y a la Secretaría de su grupo, no a las de otro', () => {
    expect(puedeAdministrarUnidades(actorCon('jefeDeGrupo', 'grupo', 'g1'), 'g1')).toBe(true)
    expect(puedeAdministrarUnidades(actorCon('secretariaDeGrupo', 'grupo', 'g1'), 'g1')).toBe(true)
    expect(puedeAdministrarUnidades(actorCon('jefeDeGrupo', 'grupo', 'g1'), 'g2')).toBe(false)
    expect(
      puedeAdministrarUnidades(actorCon('comisionadoDeDistrito', 'distrito', 'd1'), 'g1'),
    ).toBe(false)
  })

  test('la elevación global alcanza cualquier grupo', () => {
    expect(puedeAdministrarUnidades({ ...actor, estaElevado: true }, 'g1')).toBe(true)
  })
})

describe('puedeAdministrarEstructura', () => {
  test('permite a Administración diocesana y al administrador elevado', () => {
    expect(puedeAdministrarEstructura(actorCon('administracionDiocesana', 'diocesis', null))).toBe(
      true,
    )
    expect(puedeAdministrarEstructura({ ...actor, estaElevado: true })).toBe(true)
  })

  test('deniega al comisionado de distrito y a la jefatura de grupo', () => {
    expect(puedeAdministrarEstructura(actorCon('comisionadoDeDistrito', 'distrito', 'd1'))).toBe(
      false,
    )
    expect(puedeAdministrarEstructura(actorCon('jefeDeGrupo', 'grupo', 'g1'))).toBe(false)
  })
})
