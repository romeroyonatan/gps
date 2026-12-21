import { Database } from 'bun:sqlite'
import { describe, expect, test } from 'bun:test'
import {
  type Actor,
  type Alcance,
  alcanceSinLimites,
  aplicarMigraciones,
  type Bd,
  type Core,
  crearBusDeEventos,
  type DatosDeAuditoria,
  type Entorno,
  type Module,
  type Reloj,
} from '@gps/core'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import type { Rama } from '../src/dominio/ramas'
import { ramasDeLasUnidades } from '../src/dominio/unidades'
import { migraciones } from '../src/servidor/migraciones'
import {
  crearServicioDeEstructura,
  EstructuraDenegada,
  type ServicioDeEstructura,
  UnidadDenegada,
  UnidadInvalida,
} from '../src/servidor/servicio'

const HORA = new Date('1970-01-01T00:00:00Z')
type DatosDeCrearDistrito = Parameters<ServicioDeEstructura['crearDistrito']>[1]
type DatosDeCrearGrupo = Parameters<ServicioDeEstructura['crearGrupo']>[1]
type DatosDeAbrirUnidad = Parameters<ServicioDeEstructura['abrirUnidad']>[1]
type FechaDeApertura = Parameters<ServicioDeEstructura['abrirUnidad']>[2]
type ServicioDePrueba = Omit<
  ServicioDeEstructura,
  'crearDistrito' | 'crearGrupo' | 'cerrarGrupo' | 'abrirUnidad'
> & {
  crearDistrito(datos: DatosDeCrearDistrito): ReturnType<ServicioDeEstructura['crearDistrito']>
  crearGrupo(datos: DatosDeCrearGrupo): ReturnType<ServicioDeEstructura['crearGrupo']>
  cerrarGrupo(grupoId: string): ReturnType<ServicioDeEstructura['cerrarGrupo']>
  abrirUnidad(
    datos: DatosDeAbrirUnidad,
    fechaDeApertura?: FechaDeApertura,
  ): ReturnType<ServicioDeEstructura['abrirUnidad']>
}

/** Un modulo con la base migrada y un Core de ids fijos: asi los tests pueden
 *  afirmar valores exactos en vez de rangos. El reloj es fijo en HORA por
 *  default; algun test lo reemplaza por uno que avanza para verificar que una
 *  operacion mueve `actualizadoEn`. La fecha es epoch 1970 para que una hora
 *  del sistema colada se distinga de un vistazo en vez de parecer plausible. */
function montarConBd(
  reloj: Reloj = { ahora: () => HORA },
  entorno: Entorno = 'prueba',
): {
  servicio: ServicioDePrueba
  servicioReal: ServicioDeEstructura
  bd: Bd
  eventos: Core['eventos']
  auditorias: { datos: DatosDeAuditoria; enTransaccion: boolean }[]
} {
  const base = new Database(':memory:')
  base.exec('PRAGMA foreign_keys = ON')
  const bd: Bd = drizzle(base)

  let contador = 0
  const eventos = crearBusDeEventos()
  const auditorias: { datos: DatosDeAuditoria; enTransaccion: boolean }[] = []
  const core: Core = {
    config: { version: '0.0.0', entorno, puerto: 0, auth: null },
    logger: { info: () => {}, error: () => {} },
    reloj,
    bd,
    eventos,
    auditoria: {
      registrar: (datos, ejecutor) => {
        auditorias.push({ datos, enTransaccion: ejecutor !== undefined })
        return `evento_de_auditoria_test_${auditorias.length}`
      },
    },
    modulos: ['estructura'],
    // Falso pero con el comportamiento que importa: sellar y verificar cierran
    // entre si, y un dato alterado no verifica.
    sellador: {
      sellar: (datos: string) => ({ sello: `sellado:${datos}`, claveId: 'prueba' }),
      verificar: (datos: string, sello: { sello: string; claveId: string }) =>
        sello.claveId === 'prueba' && sello.sello === `sellado:${datos}`,
    },
    almacenamiento: {
      guardar: async () => {},
      leer: async () => new Uint8Array(),
      eliminar: async () => {},
    },
    conversorDeImagenes: { aJpeg: async (contenido: Uint8Array) => contenido },
    // Falso pero estable y sensible al contenido, que es lo que los tests miran.
    hash: (contenido: Uint8Array | string) =>
      `hash:${typeof contenido === 'string' ? contenido : contenido.join(',')}`,
    nuevoId: (prefijo) => `${prefijo}_${++contador}`,
    nuevoSecreto: () => `secreto_${++contador}`,
  }

  const modulo: Module<object> = {
    name: 'estructura',
    dependencies: [],
    migraciones,
    createServices: () => ({}),
    accesoAlModulo: { porDefecto: 'denegado', permitidos: [] },
    registerSchema: () => {},
  }
  aplicarMigraciones(core, [modulo])
  const servicioReal = crearServicioDeEstructura(core)
  const servicio: ServicioDePrueba = {
    ...servicioReal,
    crearDistrito: (datos) => servicioReal.crearDistrito(alcanceSinLimites(), datos),
    crearGrupo: (datos) => servicioReal.crearGrupo(alcanceSinLimites(), datos),
    cerrarGrupo: (grupoId) => servicioReal.cerrarGrupo(alcanceSinLimites(), grupoId),
    abrirUnidad: (datos, fechaDeApertura) =>
      servicioReal.abrirUnidad(alcanceSinLimites(), datos, fechaDeApertura),
  }
  return { servicio, servicioReal, bd, eventos, auditorias }
}

const montar = (): ServicioDePrueba => montarConBd().servicio

function alcanceConRolDeGrupo(rol: Actor['roles'][number]['rol'], grupoId: string): Alcance {
  const base = alcanceSinLimites()
  return {
    ...base,
    actor: {
      ...base.actor,
      roles: [{ rol, ambito: { tipo: 'grupo', id: grupoId } }],
      estaElevado: false,
    },
    esAdministrador: false,
  }
}

/** Casi todos los tests abrian ramas y solo miran que rama quedo. Con unidades
 *  hace falta un nombre, que a esos tests no les importa: lo pone el helper. */
const abrirUnidadDe = (servicio: ServicioDePrueba, grupoId: string, rama: Rama) =>
  servicio.abrirUnidad({ grupoId, rama, sexo: 'mixta', nombre: `La de ${rama}` })

describe('crearDistrito', () => {
  test('devuelve el distrito con el id y las marcas que da Core', () => {
    const servicio = montar()
    expect(servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })).resolves.toEqual({
      id: 'distrito_1',
      numero: 1,
      zona: 'San Isidro',
      cerradoEn: null,
      creadoEn: HORA,
      actualizadoEn: HORA,
    })
  })
})

describe('fechas de apertura de demo', () => {
  const fecha = '2000-01-01'
  const reloj = { ahora: () => new Date('2026-08-27T12:00:00Z') }

  test('siembra los períodos históricos sin retroceder el reloj de creación', async () => {
    const { servicioReal, bd } = montarConBd(reloj, 'demo')
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' }, fecha)
    const grupo = await servicioReal.crearGrupo(
      admin,
      { numero: 42, nombre: 'Ceferino', distritoId: distrito.id },
      fecha,
    )
    const unidad = await servicioReal.abrirUnidad(
      admin,
      { grupoId: grupo.id, rama: 'scouts', sexo: 'mixta', nombre: 'San Jorge' },
      fecha,
    )

    expect(distrito.creadoEn).toEqual(reloj.ahora())
    expect(await servicioReal.gruposAbiertosEn(fecha)).toEqual(new Set([grupo.id]))
    expect(await servicioReal.historialDeDistritosDeGrupos()).toMatchObject([
      { grupoId: grupo.id, distritoId: distrito.id, desde: fecha, hasta: null },
    ])
    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_unidad WHERE unidad_id = ${unidad.id}`,
      ),
    ).toEqual([[fecha, null]])
  })

  test('siembra un cierre histórico sólo en demo y conserva el momento de la escritura', async () => {
    const ahora = new Date('2026-08-27T12:00:00Z')
    const { servicioReal, bd, eventos } = montarConBd({ ahora: () => ahora }, 'demo')
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' }, fecha)
    const grupo = await servicioReal.crearGrupo(
      admin,
      { numero: 42, nombre: 'Ceferino', distritoId: distrito.id },
      fecha,
    )
    const unidad = await servicioReal.abrirUnidad(
      admin,
      { grupoId: grupo.id, rama: 'scouts', sexo: 'mixta', nombre: 'San Jorge' },
      fecha,
    )
    const cierres: string[] = []
    eventos.suscribir('GrupoCerrado', ({ fecha: cerrada }) => {
      cierres.push(cerrada)
    })

    await servicioReal.cerrarGrupo(admin, grupo.id, '2024-08-24')

    expect(cierres).toEqual(['2024-08-24'])
    expect(await servicioReal.gruposAbiertosEn('2024-08-24')).toContain(grupo.id)
    expect(await servicioReal.gruposAbiertosEn('2024-08-25')).not.toContain(grupo.id)
    const cerrado = (await servicioReal.listarDistritos(admin, true))
      .flatMap((distrito) => distrito.grupos)
      .find((uno) => uno.id === grupo.id)
    expect(cerrado?.cerradoEn && aFechaDeCalendario(cerrado.cerradoEn)).toBe('2024-08-24')
    expect(cerrado?.actualizadoEn).toEqual(ahora)
    expect(
      bd.values<[string | null]>(
        sql`SELECT hasta FROM periodos_de_unidad WHERE unidad_id = ${unidad.id}`,
      ),
    ).toEqual([['2024-08-24']])
    await servicioReal.reabrirGrupo(admin, grupo.id)
    expect(await servicioReal.gruposAbiertosEn('2026-08-27')).toContain(grupo.id)
  })

  test('rechaza fechas inválidas, futuras y fuera del entorno demo', async () => {
    const admin = alcanceSinLimites()
    const demo = montarConBd(reloj, 'demo').servicioReal
    await expect(
      demo.crearDistrito(admin, { numero: 1, zona: 'Norte' }, '2026-02-30'),
    ).rejects.toThrow('válida y no futura')
    await expect(
      demo.crearDistrito(admin, { numero: 1, zona: 'Norte' }, '2027-01-01'),
    ).rejects.toThrow('válida y no futura')
    const distritoDemo = await demo.crearDistrito(admin, { numero: 1, zona: 'Norte' }, fecha)
    const grupoDemo = await demo.crearGrupo(
      admin,
      { numero: 42, nombre: 'Ceferino', distritoId: distritoDemo.id },
      fecha,
    )
    await expect(demo.cerrarGrupo(admin, grupoDemo.id, '1999-12-31')).rejects.toThrow(
      'no anterior a la apertura',
    )
    await expect(demo.cerrarGrupo(admin, grupoDemo.id, '2026-08-28')).rejects.toThrow('ni futura')
    await expect(demo.cerrarGrupo(admin, grupoDemo.id, '2026-02-30')).rejects.toThrow('ni futura')

    const normal = montarConBd(reloj).servicioReal
    await expect(normal.crearDistrito(admin, { numero: 1, zona: 'Norte' }, fecha)).rejects.toThrow(
      'sólo se admite al sembrar el demo',
    )
    const distrito = await normal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await normal.crearGrupo(admin, {
      numero: 42,
      nombre: 'Ceferino',
      distritoId: distrito.id,
    })
    await expect(normal.cerrarGrupo(admin, grupo.id, fecha)).rejects.toThrow(
      'sólo se admite al sembrar el demo',
    )
  })
})

describe('administración de distritos y grupos', () => {
  test('sólo Administración diocesana y la elevación pueden escribir', async () => {
    const { servicioReal, auditorias } = montarConBd()
    const alcanceComisionado: Alcance = {
      ...alcanceSinLimites(),
      actor: {
        ...alcanceSinLimites().actor,
        roles: [
          {
            rol: 'comisionadoDeDistrito',
            ambito: { tipo: 'distrito', id: 'd1' },
          },
        ],
        estaElevado: false,
      },
      esAdministrador: false,
    }
    await expect(
      servicioReal.crearDistrito(alcanceComisionado, { numero: 1, zona: 'Norte' }),
    ).rejects.toThrow(EstructuraDenegada)
    expect(auditorias).toHaveLength(0)
  })

  test('cierra y reabre un distrito, conserva períodos y audita cada escritura', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicioReal, bd, auditorias } = montarConBd({ ahora: () => ahora })
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 42,
      nombre: 'Ceferino',
      distritoId: distrito.id,
    })
    await expect(servicioReal.cerrarDistrito(admin, distrito.id)).rejects.toThrow('grupos abiertos')

    await servicioReal.corregirDistrito(admin, distrito.id, 'Norte nuevo')
    ahora = new Date('2024-01-02T12:00:00Z')
    await servicioReal.cerrarGrupo(admin, grupo.id)
    await servicioReal.cerrarDistrito(admin, distrito.id)
    await expect(
      servicioReal.crearDistrito(admin, { numero: 1, zona: 'Otra zona' }),
    ).rejects.toThrow('reabrilo')
    await expect(
      servicioReal.crearGrupo(admin, { numero: 43, nombre: 'Otro', distritoId: distrito.id }),
    ).rejects.toThrow('no existe o está cerrado')
    await expect(servicioReal.reabrirDistrito(admin, distrito.id)).rejects.toThrow('mismo día')

    ahora = new Date('2024-01-04T12:00:00Z')
    await servicioReal.reabrirDistrito(admin, distrito.id)
    await expect(
      servicioReal.crearGrupo(admin, { numero: 43, nombre: 'Otro', distritoId: distrito.id }),
    ).resolves.toMatchObject({ distritoId: distrito.id })

    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_distrito WHERE distrito_id = ${distrito.id} ORDER BY desde`,
      ),
    ).toEqual([
      ['2024-01-01', '2024-01-02'],
      ['2024-01-04', null],
    ])
    expect(auditorias.map(({ datos }) => datos.accion)).toEqual([
      'crearDistrito',
      'crearGrupo',
      'corregirDistrito',
      'cerrarGrupo',
      'cerrarDistrito',
      'reabrirDistrito',
      'crearGrupo',
    ])
    expect(auditorias.every(({ enTransaccion }) => enTransaccion)).toBe(true)
  })

  test('crea grupos vacíos, corrige y pasa de distrito sin reescribir la historia', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicioReal, bd, auditorias } = montarConBd({ ahora: () => ahora })
    const admin = alcanceSinLimites()
    const primero = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const segundo = await servicioReal.crearDistrito(admin, { numero: 2, zona: 'Sur' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 42,
      nombre: 'Ceferino',
      distritoId: primero.id,
    })
    expect((await servicioReal.obtenerGrupo(grupo.id))?.unidades).toEqual([])
    await servicioReal.corregirGrupo(admin, grupo.id, 'Ceferino corregido')
    const unidad = await servicioReal.abrirUnidad(admin, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })

    ahora = new Date('2024-01-02T12:00:00Z')
    await servicioReal.pasarGrupoDeDistrito(admin, grupo.id, segundo.id)
    expect(
      (await servicioReal.historialDeDistritosDeGrupos())
        .filter(({ grupoId }) => grupoId === grupo.id)
        .map(({ distritoId, desde, hasta }) => ({ distritoId, desde, hasta })),
    ).toEqual([
      { distritoId: primero.id, desde: '2024-01-01', hasta: '2024-01-01' },
      { distritoId: segundo.id, desde: '2024-01-02', hasta: null },
    ])

    ahora = new Date('2024-01-03T12:00:00Z')
    await servicioReal.cerrarGrupo(admin, grupo.id)
    await expect(
      servicioReal.crearGrupo(admin, { numero: 42, nombre: 'Duplicado', distritoId: segundo.id }),
    ).rejects.toThrow('reabrilo')
    await expect(servicioReal.reabrirGrupo(admin, grupo.id)).rejects.toThrow('mismo día')
    ahora = new Date('2024-01-04T12:00:00Z')
    await servicioReal.reabrirGrupo(admin, grupo.id)
    expect((await servicioReal.obtenerGrupo(grupo.id))?.unidades).toEqual([])
    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_grupo WHERE grupo_id = ${grupo.id} ORDER BY desde`,
      ),
    ).toEqual([
      ['2024-01-01', '2024-01-03'],
      ['2024-01-04', null],
    ])
    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_unidad WHERE unidad_id = ${unidad.id} ORDER BY desde`,
      ),
    ).toEqual([['2024-01-01', '2024-01-03']])
    expect(
      (await servicioReal.historialDeDistritosDeGrupos())
        .filter(({ grupoId }) => grupoId === grupo.id)
        .map(({ distritoId, desde, hasta }) => ({ distritoId, desde, hasta })),
    ).toEqual([
      { distritoId: primero.id, desde: '2024-01-01', hasta: '2024-01-01' },
      { distritoId: segundo.id, desde: '2024-01-02', hasta: '2024-01-03' },
      { distritoId: segundo.id, desde: '2024-01-04', hasta: null },
    ])
    expect(auditorias.map(({ datos }) => datos.accion)).toEqual([
      'crearDistrito',
      'crearDistrito',
      'crearGrupo',
      'corregirGrupo',
      'abrirUnidad',
      'pasarGrupoDeDistrito',
      'cerrarGrupo',
      'reabrirGrupo',
    ])
    expect(auditorias.every(({ enTransaccion }) => enTransaccion)).toBe(true)
  })
})

describe('eventos de cierre', () => {
  test('publica cada cierre una vez y después del commit', async () => {
    const { servicioReal, eventos, bd } = montarConBd()
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 42,
      nombre: 'Ceferino',
      distritoId: distrito.id,
    })
    const gruposAlCerrar: { grupoId: string; fecha: string; cerrado: boolean }[] = []
    const distritosAlCerrar: { distritoId: string; fecha: string; cerrado: boolean }[] = []
    eventos.suscribir('GrupoCerrado', ({ grupoId, fecha }) => {
      const [cerradoEn] = bd.values<[number | null]>(
        sql`SELECT cerrado_en FROM grupos WHERE id = ${grupoId}`,
      )
      gruposAlCerrar.push({ grupoId, fecha, cerrado: cerradoEn !== null })
    })
    eventos.suscribir('DistritoCerrado', ({ distritoId, fecha }) => {
      const [cerradoEn] = bd.values<[number | null]>(
        sql`SELECT cerrado_en FROM distritos WHERE id = ${distritoId}`,
      )
      distritosAlCerrar.push({ distritoId, fecha, cerrado: cerradoEn !== null })
    })

    await servicioReal.cerrarGrupo(admin, grupo.id)
    await servicioReal.cerrarDistrito(admin, distrito.id)

    expect(gruposAlCerrar).toHaveLength(1)
    expect(gruposAlCerrar[0]).toMatchObject({ grupoId: grupo.id, cerrado: true })
    expect(distritosAlCerrar).toHaveLength(1)
    expect(distritosAlCerrar[0]).toMatchObject({ distritoId: distrito.id, cerrado: true })
  })
})

describe('expandirAlcance', () => {
  test('expande grupo, distrito y sudo sin dar poder al administrador no elevado', async () => {
    const servicio = montar()
    const distrito1 = await servicio.crearDistrito({ numero: 1, zona: 'Norte' })
    const distrito2 = await servicio.crearDistrito({ numero: 2, zona: 'Sur' })
    const grupo1 = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito1.id })
    const grupo2 = await servicio.crearGrupo({ numero: 2, nombre: 'Dos', distritoId: distrito2.id })
    const actor = {
      personaId: 'persona_1',
      roles: [
        {
          rol: 'comisionadoDeDistrito' as const,
          ambito: { tipo: 'distrito' as const, id: distrito1.id },
        },
      ],
      esAdministradorDesignado: true,
      estaElevado: false,
    }

    expect(await servicio.expandirAlcance(actor)).toEqual({
      actor,
      distritosVisibles: [distrito1.id],
      gruposVisibles: [grupo1.id],
      esAdministrador: false,
    })
    expect(await servicio.expandirAlcance({ ...actor, roles: [] })).toEqual({
      actor: { ...actor, roles: [] },
      distritosVisibles: [],
      gruposVisibles: [],
      esAdministrador: false,
    })
    expect(await servicio.expandirAlcance({ ...actor, roles: [], estaElevado: true })).toEqual({
      actor: { ...actor, roles: [], estaElevado: true },
      distritosVisibles: [distrito1.id, distrito2.id],
      gruposVisibles: [grupo1.id, grupo2.id],
      esAdministrador: true,
    })
  })
})

describe('listarDistritos', () => {
  test('sin datos devuelve una lista vacia, no undefined', async () => {
    expect(await montar().listarDistritos(alcanceSinLimites())).toEqual([])
  })

  test('las marcas vuelven de la base como Date, no como el entero que guarda', async () => {
    // El resultado de listarDistritos sale de una fila releida, asi que es lo
    // unico que verifica el ida y vuelta timestamp_ms <-> Date del mapeo.
    const servicio = montar()
    await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const [distrito] = await servicio.listarDistritos(alcanceSinLimites())
    expect(distrito?.creadoEn).toEqual(HORA)
    expect(distrito?.actualizadoEn).toEqual(HORA)
  })

  test('devuelve el arbol armado: distrito, sus grupos y sus ramas', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 42,
      nombre: 'Ceferino Namuncurá',
      distritoId: distrito.id,
    })
    await abrirUnidadDe(servicio, grupo.id, 'lobatos')
    await abrirUnidadDe(servicio, grupo.id, 'scouts')

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol).toHaveLength(1)
    expect(arbol[0]?.zona).toBe('San Isidro')
    expect(arbol[0]?.grupos).toHaveLength(1)
    expect(arbol[0]?.grupos[0]?.numero).toBe(42)
    expect(ramasDeLasUnidades(arbol[0]?.grupos[0]?.unidades ?? [])).toEqual(['lobatos', 'scouts'])
  })

  test('incluye cierres sólo en el directorio de Administración diocesana', async () => {
    const { servicioReal } = montarConBd()
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'San Isidro' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 42,
      nombre: 'Ceferino',
      distritoId: distrito.id,
    })
    const jefe = alcanceConRolDeGrupo('jefeDeGrupo', grupo.id)

    await servicioReal.cerrarGrupo(admin, grupo.id)
    expect((await servicioReal.listarDistritos(jefe))[0]?.grupos).toEqual([])
    expect((await servicioReal.listarDistritos(admin))[0]?.grupos).toEqual([])
    await servicioReal.cerrarDistrito(admin, distrito.id)

    expect(await servicioReal.listarDistritos(jefe)).toEqual([])
    expect(await servicioReal.listarDistritos(jefe, true)).toEqual([])
    expect(await servicioReal.listarDistritos(admin)).toEqual([])
    expect(await servicioReal.listarDistritos(admin, true)).toMatchObject([
      { id: distrito.id, grupos: [{ id: grupo.id }] },
    ])
  })

  test('las unidades vuelven en orden del catalogo, no en el que se abrieron', async () => {
    // La pantalla las muestra de menor a mayor edad; que ese orden dependa de
    // en que orden se cargaron seria un bug dificil de ver.
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    await abrirUnidadDe(servicio, grupo.id, 'rovers')
    await abrirUnidadDe(servicio, grupo.id, 'castores')
    await abrirUnidadDe(servicio, grupo.id, 'scouts')

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol[0]?.grupos[0]?.unidades.map((unidad) => unidad.rama)).toEqual([
      'castores',
      'scouts',
      'rovers',
    ])
  })

  test('dentro de una rama las unidades vienen por nombre', async () => {
    // Dos tropas scout: el orden lo decide el nombre y no el de carga, por la
    // misma razon que el orden entre ramas lo decide el catalogo.
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    await servicio.abrirUnidad({
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'masculina',
      nombre: 'San Jorge',
    })
    await servicio.abrirUnidad({
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'femenina',
      nombre: 'Ana Frank',
    })

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol[0]?.grupos[0]?.unidades.map((unidad) => unidad.nombre)).toEqual([
      'Ana Frank',
      'San Jorge',
    ])
  })

  test('un grupo sin unidades abiertas viene con la lista vacia', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    await servicio.crearGrupo({ numero: 88, nombre: 'Ocho Ocho', distritoId: distrito.id })

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol[0]?.grupos[0]?.unidades).toEqual([])
  })

  test('un distrito sin grupos viene con la lista vacia', async () => {
    const servicio = montar()
    await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    expect((await servicio.listarDistritos(alcanceSinLimites()))[0]?.grupos).toEqual([])
  })

  test('distritos y grupos vienen ordenados por numero, no por orden de carga', async () => {
    const servicio = montar()
    const sur = await servicio.crearDistrito({ numero: 2, zona: 'Quilmes' })
    await servicio.crearDistrito({ numero: 1, zona: 'Ciudad' })
    await servicio.crearGrupo({ numero: 42, nombre: 'Cuarenta', distritoId: sur.id })
    await servicio.crearGrupo({ numero: 7, nombre: 'Siete', distritoId: sur.id })

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol.map((distrito) => distrito.numero)).toEqual([1, 2])
    expect(arbol[1]?.grupos.map((grupo) => grupo.numero)).toEqual([7, 42])
  })

  test('dos distritos con el mismo numero no se pueden crear', async () => {
    // La clave natural la impone la base, no el servicio: es lo unico que no
    // se puede saltear.
    const servicio = montar()
    await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    expect(servicio.crearDistrito({ numero: 1, zona: 'Quilmes' })).rejects.toThrow()
  })

  test('una unidad de una rama que ya no esta en el catalogo no se muestra', async () => {
    // Sacar una rama de RAMAS esta descripto como cambio solo de codigo, pero
    // unidades sigue guardando el id viejo. Que se cuele hasta el enum de
    // GraphQL anula la query entera -`rama: Rama!` es no nulo hasta arriba-,
    // asi que el servicio la filtra: se pierde una unidad, no la app.
    const { servicio, bd } = montarConBd()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    await abrirUnidadDe(servicio, grupo.id, 'scouts')
    bd.run(
      sql.raw(
        `INSERT INTO unidades (id, grupo_id, rama, sexo, nombre, cerrada_en, creado_en, actualizado_en)
         VALUES ('u_vieja', '${grupo.id}', 'pioneros', 'mixta', 'Los Pioneros', NULL, 0, 0)`,
      ),
    )

    const arbol = await servicio.listarDistritos(alcanceSinLimites())
    expect(arbol[0]?.grupos[0]?.unidades.map((unidad) => unidad.rama)).toEqual(['scouts'])
  })
})

describe('obtenerGrupo', () => {
  test('devuelve el grupo con sus unidades abiertas, ordenadas por catalogo', async () => {
    const { servicio } = montarConBd()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 42,
      nombre: 'Ceferino Namuncurá',
      distritoId: distrito.id,
    })
    // Se abren desordenadas a proposito: el orden de salida tiene que ser el
    // del catalogo, no el de insercion.
    await abrirUnidadDe(servicio, grupo.id, 'scouts')
    await abrirUnidadDe(servicio, grupo.id, 'castores')

    const obtenido = await servicio.obtenerGrupo(grupo.id)
    expect(obtenido?.unidades.map((unidad) => unidad.rama)).toEqual(['castores', 'scouts'])
  })

  test('devuelve null si el grupo no existe', async () => {
    expect(await montarConBd().servicio.obtenerGrupo('grupo_inexistente')).toBeNull()
  })

  test('devuelve null si el grupo esta cerrado', async () => {
    // Para los otros modulos un grupo cerrado no existe, igual que no aparece
    // en listarDistritos. Asi "no se puede inscribir a nadie en un grupo
    // cerrado" no necesita una regla aparte.
    const { servicio } = montarConBd()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'Quilmes' })
    const grupo = await servicio.crearGrupo({
      numero: 19,
      nombre: 'San Miguel Arcángel',
      distritoId: distrito.id,
    })
    await servicio.cerrarGrupo(grupo.id)

    expect(await servicio.obtenerGrupo(grupo.id)).toBeNull()
  })

  test('un grupo sin unidades abiertas devuelve la lista vacia', async () => {
    const { servicio } = montarConBd()
    const distrito = await servicio.crearDistrito({ numero: 4, zona: 'Morón' })
    const grupo = await servicio.crearGrupo({
      numero: 88,
      nombre: 'Padre Mario Pantaleo',
      distritoId: distrito.id,
    })
    expect((await servicio.obtenerGrupo(grupo.id))?.unidades).toEqual([])
  })
})

async function montarConGrupo() {
  const { servicio, servicioReal, auditorias } = montarConBd()
  const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
  const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
  return { servicio, servicioReal, grupo, auditorias }
}

describe('abrirUnidad', () => {
  test('sólo la jefatura o la Secretaría de ese grupo pueden abrir unidades', async () => {
    const { servicioReal, grupo } = await montarConGrupo()
    const otraJefatura = alcanceConRolDeGrupo('jefeDeGrupo', 'grupo_ajeno')
    const secretaria = alcanceConRolDeGrupo('secretariaDeGrupo', grupo.id)
    const datos = {
      grupoId: grupo.id,
      rama: 'scouts' as const,
      sexo: 'mixta' as const,
      nombre: 'San Jorge',
    }

    await expect(servicioReal.abrirUnidad(otraJefatura, datos)).rejects.toThrow(UnidadDenegada)
    await expect(servicioReal.abrirUnidad(secretaria, datos)).resolves.toMatchObject({
      nombre: 'San Jorge',
    })
  })

  test('la unidad de puesta en marcha sólo se abre por la ruta interna de Administración', async () => {
    const { servicioReal, grupo, auditorias } = await montarConGrupo()
    const base = alcanceSinLimites()
    const administracion = {
      ...base,
      actor: {
        ...base.actor,
        roles: [
          {
            rol: 'administracionDiocesana' as const,
            ambito: { tipo: 'diocesis' as const, id: null },
          },
        ],
        estaElevado: false,
      },
      esAdministrador: false,
    }
    const datos = {
      grupoId: grupo.id,
      rama: 'scouts' as const,
      sexo: 'mixta' as const,
      nombre: 'Primera unidad',
    }

    await expect(servicioReal.abrirUnidad(administracion, datos)).rejects.toThrow(UnidadDenegada)
    const unidad = await servicioReal.abrirUnidadParaPuestaEnMarcha(administracion, datos)
    expect(unidad.nombre).toBe('Primera unidad')
    expect(auditorias.at(-1)).toMatchObject({
      enTransaccion: true,
      datos: { accion: 'abrirUnidad', entidadId: unidad.id },
    })
    await expect(
      servicioReal.abrirUnidadParaPuestaEnMarcha(alcanceConRolDeGrupo('jefeDeGrupo', grupo.id), {
        ...datos,
        nombre: 'Otra',
      }),
    ).rejects.toThrow(EstructuraDenegada)
  })

  test('un grupo puede tener dos tropas scout, que es lo que antes no podia', async () => {
    const { servicio, grupo } = await montarConGrupo()
    await servicio.abrirUnidad({
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'femenina',
      nombre: 'Santa Juana',
    })
    expect(
      servicio.abrirUnidad({
        grupoId: grupo.id,
        rama: 'scouts',
        sexo: 'masculina',
        nombre: 'San Jorge',
      }),
    ).resolves.toMatchObject({ nombre: 'San Jorge', sexo: 'masculina' })
  })

  test('audita el alta en la misma transacción', async () => {
    const { servicioReal, grupo, auditorias } = await montarConGrupo()
    const unidad = await servicioReal.abrirUnidad(alcanceConRolDeGrupo('jefeDeGrupo', grupo.id), {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })

    expect(auditorias.at(-1)).toMatchObject({
      enTransaccion: true,
      datos: {
        accion: 'abrirUnidad',
        entidadTipo: 'unidad',
        entidadId: unidad.id,
        grupoId: grupo.id,
      },
    })
  })

  test('dos unidades abiertas de la misma rama no pueden compartir nombre', async () => {
    const { servicio, grupo } = await montarConGrupo()
    const datos = {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    } as const
    await servicio.abrirUnidad(datos)
    expect(servicio.abrirUnidad(datos)).rejects.toThrow()
  })

  test('el mismo nombre se puede repetir en otra rama', async () => {
    const { servicio, grupo } = await montarConGrupo()
    await servicio.abrirUnidad({
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })
    expect(
      servicio.abrirUnidad({
        grupoId: grupo.id,
        rama: 'raiders',
        sexo: 'mixta',
        nombre: 'San Jorge',
      }),
    ).resolves.toMatchObject({ rama: 'raiders' })
  })

  test('el nombre en blanco no alcanza: es lo unico que distingue dos unidades', async () => {
    const { servicio, grupo } = await montarConGrupo()
    expect(
      servicio.abrirUnidad({ grupoId: grupo.id, rama: 'scouts', sexo: 'mixta', nombre: '   ' }),
    ).rejects.toThrow(UnidadInvalida)
  })

  test('el nombre se guarda sin los espacios de los bordes', async () => {
    const { servicio, grupo } = await montarConGrupo()
    expect(
      servicio.abrirUnidad({
        grupoId: grupo.id,
        rama: 'scouts',
        sexo: 'mixta',
        nombre: '  San Jorge  ',
      }),
    ).resolves.toMatchObject({ nombre: 'San Jorge' })
  })

  test('una rama que no esta en el catalogo no abre unidad', async () => {
    const { servicio, grupo } = await montarConGrupo()
    expect(
      servicio.abrirUnidad({
        grupoId: grupo.id,
        rama: 'pioneros' as never,
        sexo: 'mixta',
        nombre: 'Los Pioneros',
      }),
    ).rejects.toThrow(UnidadInvalida)
  })

  test('un grupo cerrado no abre unidades', async () => {
    const { servicio, grupo } = await montarConGrupo()
    await servicio.cerrarGrupo(grupo.id)
    expect(
      servicio.abrirUnidad({
        grupoId: grupo.id,
        rama: 'scouts',
        sexo: 'mixta',
        nombre: 'San Jorge',
      }),
    ).rejects.toThrow(UnidadInvalida)
  })

  test('un grupo que no existe no abre unidades', async () => {
    const { servicio } = montarConBd()
    expect(
      servicio.abrirUnidad({
        grupoId: 'grupo_inexistente',
        rama: 'scouts',
        sexo: 'mixta',
        nombre: 'San Jorge',
      }),
    ).rejects.toThrow(UnidadInvalida)
  })
})

describe('cerrarUnidad', () => {
  test('cierra una unidad vacía y audita el período en la transacción', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicioReal, bd, auditorias } = montarConBd({ ahora: () => ahora })
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 1,
      nombre: 'Uno',
      distritoId: distrito.id,
    })
    const jefatura = alcanceConRolDeGrupo('jefeDeGrupo', grupo.id)
    const unidad = await servicioReal.abrirUnidad(jefatura, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })

    ahora = new Date('2024-01-02T12:00:00Z')
    await servicioReal.cerrarUnidad(jefatura, grupo.id, unidad.id)

    expect((await servicioReal.obtenerGrupo(grupo.id))?.unidades).toEqual([])
    await expect(servicioReal.unidadesCerradasDeGrupo(jefatura, grupo.id)).resolves.toMatchObject([
      { id: unidad.id, nombre: 'San Jorge', rama: 'scouts' },
    ])
    await expect(
      servicioReal.unidadesCerradasDeGrupo(
        alcanceConRolDeGrupo('jefeDeGrupo', 'otro_grupo'),
        grupo.id,
      ),
    ).rejects.toBeInstanceOf(UnidadDenegada)
    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_unidad WHERE unidad_id = ${unidad.id}`,
      ),
    ).toEqual([['2024-01-01', '2024-01-02']])
    expect(auditorias.at(-1)).toMatchObject({
      enTransaccion: true,
      datos: { accion: 'cerrarUnidad', entidadTipo: 'unidad', entidadId: unidad.id },
    })
  })
})

describe('reabrirUnidad', () => {
  test('recupera la misma unidad y abre otro período después del cierre', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicioReal, bd, auditorias } = montarConBd({ ahora: () => ahora })
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 1,
      nombre: 'Uno',
      distritoId: distrito.id,
    })
    const jefatura = alcanceConRolDeGrupo('jefeDeGrupo', grupo.id)
    const unidad = await servicioReal.abrirUnidad(jefatura, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })

    ahora = new Date('2024-01-02T12:00:00Z')
    await servicioReal.cerrarGrupo(admin, grupo.id)
    ahora = new Date('2024-01-03T12:00:00Z')
    await servicioReal.reabrirGrupo(admin, grupo.id)
    await expect(
      servicioReal.abrirUnidad(jefatura, {
        grupoId: grupo.id,
        rama: 'scouts',
        sexo: 'mixta',
        nombre: 'San Jorge',
      }),
    ).rejects.toThrow('reabrila')

    await expect(servicioReal.reabrirUnidad(jefatura, unidad.id)).resolves.toMatchObject({
      id: unidad.id,
      nombre: 'San Jorge',
      cerradaEn: null,
    })
    expect(
      bd.values<[string, string | null]>(
        sql`SELECT desde, hasta FROM periodos_de_unidad WHERE unidad_id = ${unidad.id} ORDER BY desde`,
      ),
    ).toEqual([
      ['2024-01-01', '2024-01-02'],
      ['2024-01-03', null],
    ])
    expect(auditorias.map(({ datos }) => datos.accion)).toContain('reabrirUnidad')
    expect(auditorias.every(({ enTransaccion }) => enTransaccion)).toBe(true)
  })
})

describe('renombrarUnidad', () => {
  test('cambia el nombre propio y conserva rama, sexo y unidad', async () => {
    const { servicioReal, grupo, auditorias } = await montarConGrupo()
    const jefatura = alcanceConRolDeGrupo('jefeDeGrupo', grupo.id)
    const unidad = await servicioReal.abrirUnidad(jefatura, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'femenina',
      nombre: 'Tropa scout',
    })

    await expect(
      servicioReal.renombrarUnidad(jefatura, unidad.id, ' San Jorge '),
    ).resolves.toMatchObject({
      id: unidad.id,
      rama: 'scouts',
      sexo: 'femenina',
      nombre: 'San Jorge',
    })
    expect(auditorias.at(-1)).toMatchObject({
      enTransaccion: true,
      datos: {
        accion: 'renombrarUnidad',
        cambios: [{ campo: 'nombre', anterior: 'Tropa scout', nuevo: 'San Jorge' }],
      },
    })
  })

  test('también permite corregir el nombre de una unidad cerrada', async () => {
    const { servicioReal, grupo } = await montarConGrupo()
    const admin = alcanceSinLimites()
    const unidad = await servicioReal.abrirUnidad(alcanceConRolDeGrupo('jefeDeGrupo', grupo.id), {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'Tropa scout',
    })
    await servicioReal.cerrarGrupo(admin, grupo.id)

    await expect(
      servicioReal.renombrarUnidad(admin, unidad.id, 'San Jorge'),
    ).resolves.toMatchObject({
      nombre: 'San Jorge',
      cerradaEn: expect.any(Date),
    })
  })

  test('rechaza nombres vacíos y nombres usados por unidades cerradas', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicioReal } = montarConBd({ ahora: () => ahora })
    const admin = alcanceSinLimites()
    const distrito = await servicioReal.crearDistrito(admin, { numero: 1, zona: 'Norte' })
    const grupo = await servicioReal.crearGrupo(admin, {
      numero: 1,
      nombre: 'Uno',
      distritoId: distrito.id,
    })
    const jefatura = alcanceConRolDeGrupo('jefeDeGrupo', grupo.id)
    const unidad = await servicioReal.abrirUnidad(jefatura, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'San Jorge',
    })
    await servicioReal.abrirUnidad(jefatura, {
      grupoId: grupo.id,
      rama: 'scouts',
      sexo: 'mixta',
      nombre: 'Santa Juana',
    })
    await expect(servicioReal.renombrarUnidad(jefatura, unidad.id, '   ')).rejects.toThrow(
      UnidadInvalida,
    )

    ahora = new Date('2024-01-02T12:00:00Z')
    await servicioReal.cerrarGrupo(admin, grupo.id)
    ahora = new Date('2024-01-03T12:00:00Z')
    await servicioReal.reabrirGrupo(admin, grupo.id)
    await servicioReal.reabrirUnidad(jefatura, unidad.id)
    await expect(servicioReal.renombrarUnidad(jefatura, unidad.id, 'Santa Juana')).rejects.toThrow(
      'cerrada',
    )
  })
})

describe('cerrarGrupo', () => {
  test('un grupo nace activo', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    expect(grupo.cerradoEn).toBeNull()
  })

  test('un grupo cerrado desaparece del arbol', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const uno = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    await servicio.crearGrupo({ numero: 2, nombre: 'Dos', distritoId: distrito.id })
    await servicio.cerrarGrupo(uno.id)

    const arbol = await servicio.listarDistritos(alcanceConRolDeGrupo('jefeDeGrupo', uno.id))
    expect(arbol[0]?.grupos.map((grupo) => grupo.numero)).toEqual([2])
  })

  test('un distrito sin grupos activos sigue apareciendo, con la lista vacia', async () => {
    // El distrito no cerro: cerraron sus grupos. La pantalla tiene que poder
    // decir "este distrito no tiene grupos activos" en vez de esconderlo.
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const uno = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })
    await servicio.cerrarGrupo(uno.id)

    const arbol = await servicio.listarDistritos(alcanceConRolDeGrupo('jefeDeGrupo', uno.id))
    expect(arbol).toHaveLength(1)
    expect(arbol[0]?.grupos).toEqual([])
  })

  test('cerrar refresca actualizadoEn con el reloj de Core y no toca creadoEn', async () => {
    // Es la primera operacion que actualiza una fila: hasta ahora las dos marcas
    // coincidian siempre y nada verificaba que `actualizadoEn` se moviera. El
    // grupo cerrado ya no aparece en el arbol, asi que las marcas se leen de
    // la base con SQL crudo en vez de con listarDistritos.
    let ahora = HORA
    const { servicio, bd } = montarConBd({ ahora: () => ahora })
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: distrito.id })

    ahora = new Date(HORA.getTime() + 1000)
    await servicio.cerrarGrupo(grupo.id)

    const filas = bd.values<[number, number]>(
      sql`SELECT creado_en, actualizado_en FROM grupos WHERE id = ${grupo.id}`,
    )
    const fila = filas[0]
    expect(fila?.[0]).toBe(HORA.getTime())
    expect(fila?.[1]).toBe(ahora.getTime())
  })

  test('el numero de un grupo cerrado queda quemado, no se reasigna', async () => {
    // Decision del diseno: el UNIQUE de numero es global y no parcial. Si algun
    // dia los numeros se reutilizan, este test es el que va a avisar.
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({ numero: 42, nombre: 'Uno', distritoId: distrito.id })
    await servicio.cerrarGrupo(grupo.id)

    expect(
      servicio.crearGrupo({ numero: 42, nombre: 'Otro', distritoId: distrito.id }),
    ).rejects.toThrow()
  })
})

describe('listarGrupos', () => {
  test('incluye los cerrados para que sus cuentas no desaparezcan', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 7,
      nombre: 'San Jorge',
      distritoId: distrito.id,
    })
    await servicio.cerrarGrupo(grupo.id)

    expect((await servicio.listarGrupos()).map((uno) => uno.id)).toEqual([grupo.id])
  })
})

describe('gruposAbiertosEn', () => {
  test('un grupo cerrado en octubre sigue estando abierto en mayo', async () => {
    // Es el caso que hace que la pregunta lleve fecha: si devolviera solo los
    // abiertos hoy, se perderia la nomina legitima de mayo.
    let ahora = new Date('1970-01-01T12:00:00Z')
    const { servicio } = montarConBd({ ahora: () => ahora })
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 7,
      nombre: 'San Jorge',
      distritoId: distrito.id,
    })
    ahora = new Date('1970-10-15T12:00:00Z')
    await servicio.cerrarGrupo(grupo.id)

    expect(await servicio.gruposAbiertosEn('1970-05-01')).toContain(grupo.id)
    expect(await servicio.gruposAbiertosEn('1970-11-01')).not.toContain(grupo.id)
  })

  test('cerrado ese mismo dia todavia cuenta como abierto', async () => {
    // Las dos puntas inclusivas, igual que estaVigente.
    const { servicio } = montarConBd({ ahora: () => new Date('1970-10-15T12:00:00Z') })
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 7,
      nombre: 'San Jorge',
      distritoId: distrito.id,
    })
    await servicio.cerrarGrupo(grupo.id)

    expect(await servicio.gruposAbiertosEn('1970-10-15')).toContain(grupo.id)
  })

  test('un grupo que nunca cerro esta abierto siempre', async () => {
    const servicio = montar()
    const distrito = await servicio.crearDistrito({ numero: 1, zona: 'San Isidro' })
    const grupo = await servicio.crearGrupo({
      numero: 7,
      nombre: 'San Jorge',
      distritoId: distrito.id,
    })

    expect(await servicio.gruposAbiertosEn('2999-12-31')).toContain(grupo.id)
  })
})

describe('historia de grupos y distritos', () => {
  test('reaperturas y pases conservan qué existía en cada fecha', async () => {
    let ahora = new Date('2024-01-01T12:00:00Z')
    const { servicio, bd } = montarConBd({ ahora: () => ahora })
    const distrito1 = await servicio.crearDistrito({ numero: 1, zona: 'Norte' })
    const distrito2 = await servicio.crearDistrito({ numero: 2, zona: 'Sur' })
    const cerrado = await servicio.crearGrupo({
      numero: 1,
      nombre: 'Reabierto',
      distritoId: distrito1.id,
    })
    const pasado = await servicio.crearGrupo({
      numero: 2,
      nombre: 'Pasado',
      distritoId: distrito1.id,
    })

    ahora = new Date('2024-11-30T12:00:00Z')
    await servicio.cerrarGrupo(cerrado.id)
    bd.run(sql`INSERT INTO periodos_de_grupo VALUES (${cerrado.id}, '2026-03-01', NULL)`)

    bd.run(sql`UPDATE distritos_de_grupo SET hasta = '2025-05-31' WHERE grupo_id = ${pasado.id}`)
    bd.run(
      sql`INSERT INTO distritos_de_grupo VALUES (${pasado.id}, ${distrito2.id}, '2025-06-01', NULL)`,
    )
    bd.run(sql`UPDATE grupos SET distrito_id = ${distrito2.id} WHERE id = ${pasado.id}`)

    expect(await servicio.gruposAbiertosEn('2024-06-01')).toContain(cerrado.id)
    expect(await servicio.gruposAbiertosEn('2025-01-01')).not.toContain(cerrado.id)
    expect(await servicio.gruposAbiertosEn('2026-04-01')).toContain(cerrado.id)
    expect(
      (await servicio.historialDeDistritosDeGrupos())
        .filter(({ grupoId }) => grupoId === pasado.id)
        .map(({ distritoId, desde, hasta }) => ({ distritoId, desde, hasta })),
    ).toEqual([
      { distritoId: distrito1.id, desde: '2024-01-01', hasta: '2025-05-31' },
      { distritoId: distrito2.id, desde: '2025-06-01', hasta: null },
    ])
  })
})

describe('listarDistritos es el directorio de la asociación', () => {
  const alcanceDe = (grupos: string[]): Alcance => ({
    actor: {
      personaId: 'persona_1',
      roles: grupos.map((id) => ({
        rol: 'jefeDeGrupo' as const,
        ambito: { tipo: 'grupo' as const, id },
      })),
      esAdministradorDesignado: false,
      estaElevado: false,
    },
    gruposVisibles: grupos,
    distritosVisibles: [],
    esAdministrador: false,
  })

  test('un jefe de grupo ve la diócesis entera, no sólo su grupo', async () => {
    // Saber qué distritos y qué grupos hay no revela nada de la gente de un
    // grupo. Los datos de un grupo -sus personas, su cuenta, sus salidas- sí
    // van por alcance, cada uno en su módulo.
    const servicio = montar()
    const norte = await servicio.crearDistrito({ numero: 1, zona: 'Norte' })
    const sur = await servicio.crearDistrito({ numero: 2, zona: 'Sur' })
    const suyo = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: norte.id })
    await servicio.crearGrupo({ numero: 2, nombre: 'Dos', distritoId: norte.id })
    await servicio.crearGrupo({ numero: 3, nombre: 'Tres', distritoId: sur.id })

    const arbol = await servicio.listarDistritos(alcanceDe([suyo.id]))

    expect(arbol).toHaveLength(2)
    expect(arbol.flatMap((distrito) => distrito.grupos).map((grupo) => grupo.numero)).toEqual([
      1, 2, 3,
    ])
  })

  test('un grupo cerrado sigue sin aparecer', async () => {
    // El filtro que sí queda es el de vigencia, no el de alcance.
    const servicio = montar()
    const norte = await servicio.crearDistrito({ numero: 1, zona: 'Norte' })
    const abierto = await servicio.crearGrupo({ numero: 1, nombre: 'Uno', distritoId: norte.id })
    const cerrado = await servicio.crearGrupo({ numero: 2, nombre: 'Dos', distritoId: norte.id })
    await servicio.cerrarGrupo(cerrado.id)

    const arbol = await servicio.listarDistritos(alcanceDe([]))
    expect(arbol[0]?.grupos.map((grupo) => grupo.id)).toEqual([abierto.id])
  })
})
