import { Database } from 'bun:sqlite'
import { describe, expect, test } from 'bun:test'
import {
  type Alcance,
  type Bd,
  type Core,
  crearBusDeEventos,
  type DatosDeAuditoria,
} from '@gps/core'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { crearServicioDeAuditoria } from '../src/servidor/servicio'

const CREAR = `CREATE TABLE eventos_de_auditoria (
  id text primary key, ocurrido_en integer not null, actor_persona_id text,
  origen_interno text, modulo text not null, accion text not null,
  resultado text not null, elevado integer not null, grupo_id text,
  entidad_tipo text, entidad_id text, objetivo_persona_id text,
  resumen text not null, cambios text not null
)`

function montar() {
  const bd = drizzle(new Database(':memory:'))
  const registros: DatosDeAuditoria[] = []
  bd.run(CREAR)
  const core = {
    bd,
    config: { entorno: 'prueba', puerto: 0, version: 'test' },
    modulos: [],
    eventos: crearBusDeEventos(),
    auditoria: {
      registrar: (evento) => {
        registros.push(evento)
        return 'evento'
      },
    },
    reloj: { ahora: () => new Date(0) },
    nuevoId: () => 'id',
    nuevoSecreto: () => 'secreto',
    hash: () => 'hash',
    logger: { info() {}, error() {} },
    sellador: { sellar: () => ({ sello: '', claveId: '' }), verificar: () => true },
    almacenamiento: {
      guardar: async () => {},
      leer: async () => new Uint8Array(),
      eliminar: async () => {},
    },
    conversorDeImagenes: { aJpeg: async (bytes: Uint8Array) => bytes },
  } satisfies Core
  const servicio = crearServicioDeAuditoria(
    core,
    {
      nombreDe: async (id: string) => ({
        nombres: id.startsWith('actor-') ? 'Ana' : 'Beto',
        apellidos: 'Scout',
      }),
    } as never,
    {
      listarGrupos: async () => [
        { id: 'grupo-1', numero: 1, nombre: 'Uno', cerradoEn: null },
        { id: 'grupo-2', numero: 2, nombre: 'Dos', cerradoEn: null },
      ],
    } as never,
  )
  return { bd, servicio, registros }
}

function alcance(grupoId = 'grupo-1', elevado = false): Alcance {
  return {
    actor: {
      personaId: 'actor-1',
      roles: [{ rol: 'secretariaDeGrupo', ambito: { tipo: 'grupo', id: grupoId } }],
      esAdministradorDesignado: elevado,
      estaElevado: elevado,
    },
    gruposVisibles: [grupoId],
    distritosVisibles: [],
    esAdministrador: elevado,
  }
}

function insertar(
  bd: Bd,
  id: string,
  fecha: number,
  grupo: string | null,
  modulo = 'salidas',
  accion = 'editar',
  actor = 'actor-2',
) {
  bd.run(
    `INSERT INTO eventos_de_auditoria VALUES ('${id}', ${fecha}, '${actor}', null, '${modulo}', '${accion}', 'exitoso', 0, ${grupo ? `'${grupo}'` : 'null'}, 'permiso', 'p', null, '{}', '[]')`,
  )
}

describe('consulta de auditoría', () => {
  test('registra filtros de la consulta sin copiar los eventos vistos', async () => {
    const { servicio, registros } = montar()
    await servicio.listar(alcance(), {
      grupoId: 'grupo-1',
      modulo: 'salidas',
      accion: 'editar',
      desde: new Date(0),
    })

    const evento = registros.find((uno) => uno.accion === 'auditoria.consultar')
    expect(evento).toMatchObject({
      actorPersonaId: 'actor-1',
      modulo: 'auditoria',
      grupoId: 'grupo-1',
      entidadTipo: 'auditoria',
      entidadId: 'grupo-1',
      resumen: {
        grupoId: 'grupo-1',
        actorPersonaId: null,
        modulo: 'salidas',
        accion: 'editar',
        desde: new Date(0).toISOString(),
        hasta: null,
      },
    })
    expect(JSON.stringify(evento)).not.toContain('Beto Scout')
  })

  test('la auditoría del grupo muestra la consulta de la ficha de otra persona', async () => {
    const { bd, servicio } = montar()
    bd.run(`INSERT INTO eventos_de_auditoria VALUES
      ('ficha', 1, 'actor-2', null, 'personas', 'persona.consultar',
       'exitoso', 0, 'grupo-1', 'persona', 'persona-2', 'persona-2', '{}', '[]')`)

    const pagina = await servicio.listar(alcance())
    expect(pagina.eventos).toMatchObject([
      {
        accion: 'persona.consultar',
        actorPersonaId: 'actor-2',
        entidadTipo: 'persona',
        entidadId: 'persona-2',
        objetivoPersonaId: 'persona-2',
      },
    ])
  })

  test('secretaría sólo recibe su grupo y nombres legibles', async () => {
    const { bd, servicio } = montar()
    insertar(bd, 'e1', 1, 'grupo-1')
    insertar(bd, 'e2', 2, 'grupo-2')
    insertar(bd, 'e3', 3, null)
    const pagina = await servicio.listar(alcance())
    expect(pagina.eventos.map((evento) => evento.id)).toEqual(['e1'])
    expect(pagina.eventos[0]).toMatchObject({
      actorNombre: 'Ana Scout',
      grupoNombre: 'Grupo Nº1 · Uno',
    })
    await expect(servicio.listar(alcance(), { grupoId: 'grupo-2' })).rejects.toThrow(
      'No tenés acceso',
    )
  })

  test('oculta las acciones propias incluso al filtrar por el actor', async () => {
    const { bd, servicio } = montar()
    insertar(bd, 'propio', 2, 'grupo-1', 'personas', 'crear', 'actor-1')
    insertar(bd, 'ajeno', 1, 'grupo-1')

    expect((await servicio.listar(alcance())).eventos.map((evento) => evento.id)).toEqual(['ajeno'])
    expect((await servicio.listar(alcance(), { actorPersonaId: 'actor-1' })).eventos).toEqual([])
    expect(
      (await servicio.listar(alcance('grupo-1', true))).eventos.map((evento) => evento.id),
    ).toEqual(['propio', 'ajeno'])
  })

  test('muestra a quién se integró al equipo sin confundirlo con quien actuó', async () => {
    const { bd, servicio } = montar()
    bd.run(`INSERT INTO eventos_de_auditoria VALUES
      ('e1', 1, 'actor-2', null, 'personas', 'equipo.secretaria.integrar',
       'exitoso', 0, 'grupo-1', 'integranteDeEquipo', 'integrante-1', 'persona-2',
       '{"personaId":"persona-2"}', '[]')`)
    const pagina = await servicio.listar(alcance())
    expect(pagina.eventos[0]).toMatchObject({
      actorNombre: 'Ana Scout',
      objetivoPersonaId: 'persona-2',
      objetivoNombre: 'Beto Scout',
    })
  })

  test('una invitación conserva el destinatario aunque no tenga grupo', async () => {
    const { bd, servicio } = montar()
    bd.run(`INSERT INTO eventos_de_auditoria VALUES
      ('e1', 1, 'actor-1', null, 'auth', 'invitacion.activacion.emitir',
       'exitoso', 0, null, null, null, 'persona-2',
       '{"invitacionId":"invitacion-1"}', '[]')`)
    const pagina = await servicio.listar(alcance('grupo-1', true))
    expect(pagina.eventos[0]).toMatchObject({
      actorNombre: 'Ana Scout',
      objetivoNombre: 'Beto Scout',
      resumen: { invitacionId: 'invitacion-1' },
    })
  })

  test('elevación ve eventos globales y combina filtros', async () => {
    const { bd, servicio } = montar()
    insertar(bd, 'e1', 1, 'grupo-1', 'salidas', 'crear')
    insertar(bd, 'e2', 2, 'grupo-2', 'tesoreria', 'crear')
    insertar(bd, 'e3', 3, null, 'auth', 'elevar')
    const pagina = await servicio.listar(alcance('grupo-1', true), {
      modulo: 'tesoreria',
      accion: 'crear',
      desde: new Date(2),
      hasta: new Date(2),
    })
    expect(pagina.eventos.map((evento) => evento.id)).toEqual(['e2'])
  })

  test('pagina por cursor sin repetir filas con igual fecha', async () => {
    const { bd, servicio } = montar()
    insertar(bd, 'e3', 10, 'grupo-1')
    insertar(bd, 'e2', 10, 'grupo-1')
    insertar(bd, 'e1', 9, 'grupo-1')
    const primera = await servicio.listar(alcance(), { limite: 2 })
    expect(primera.eventos.map((evento) => evento.id)).toEqual(['e3', 'e2'])
    const segunda = await servicio.listar(alcance(), {
      limite: 2,
      cursor: primera.cursorSiguiente ?? undefined,
    })
    expect(segunda.eventos.map((evento) => evento.id)).toEqual(['e1'])
  })
})
