import { Database } from 'bun:sqlite'
import { describe, expect, test } from 'bun:test'
import { afiliacion } from '@gps/afiliacion/servidor'
import { archivos, autorizadores } from '@gps/archivos/servidor'
import { auth } from '@gps/auth/servidor'
import {
  alcanceSinLimites,
  aplicarMigraciones,
  type Bd,
  type Context,
  type Core,
  crearBusDeEventos,
  type Entorno,
} from '@gps/core'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { ramasDeLasUnidades } from '@gps/estructura/dominio'
import { estructura } from '@gps/estructura/servidor'
import { puedeAdministrarPlantelDeGrupo, rolesParaElegir } from '@gps/personas/dominio'
import { personas } from '@gps/personas/servidor'
import { salidas } from '@gps/salidas/servidor'
import { puedeRegistrarPagos } from '@gps/tesoreria/dominio'
import { tesoreria } from '@gps/tesoreria/servidor'
import { drizzle } from 'drizzle-orm/bun-sqlite'
import { sembrarEscenario } from '../src/servidor/escenario'

/** El dia que ven los tests. Fija y no la del sistema para que el resultado no
 *  cambie con el paso del tiempo, y posterior a todas las fechas de nacimiento
 *  que siembra el demo. */
const HORA = new Date('2026-08-27T12:00:00Z')

function montarContexto(hora: Date | (() => Date) = HORA, entorno: Entorno = 'demo'): Context {
  const base = new Database(':memory:')
  base.exec('PRAGMA foreign_keys = ON')
  const bd: Bd = drizzle(base)

  let contador = 0
  const core: Core = {
    config: { version: '0.0.0', entorno, puerto: 0, auth: null },
    logger: { info: () => {}, error: () => {} },
    // El demo siembra personas con fechas de nacimiento reales, asi que el reloj
    // no puede estar en 1970: con esa hora, nacer en 2020 seria nacer en el
    // futuro y la validacion rechazaria la siembra. Se usa una fecha fija
    // posterior a todas ellas, no la del sistema, para que el test no cambie de
    // resultado con el paso del tiempo. Al mediodia y no a medianoche:
    // aFechaDeCalendario usa componentes locales, asi que un instante a las
    // 00:00 UTC cae en el dia anterior al oeste de Greenwich.
    reloj: { ahora: () => (typeof hora === 'function' ? hora() : hora) },
    bd,
    eventos: crearBusDeEventos(),
    auditoria: { registrar: () => 'evento_de_auditoria_test' },
    modulos: ['estructura', 'personas', 'auth', 'afiliacion', 'tesoreria', 'archivos', 'salidas'],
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
    // Hexadecimal, como un hash de verdad: la siembra emite permisos y el PDF
    // imprime la huella en el pie, así que un falso que devuelva el contenido
    // entero rompe al dibujarlo.
    hash: (contenido: Uint8Array | string) => {
      const texto = typeof contenido === 'string' ? contenido : contenido.join(',')
      let acumulado = 0
      for (const caracter of texto) {
        acumulado = (acumulado * 31 + caracter.charCodeAt(0)) % 0xffffffff
      }
      return acumulado.toString(16).padStart(8, '0').repeat(8)
    },
    nuevoId: (prefijo) => `${prefijo}_${++contador}`,
    nuevoSecreto: () => `secreto_${++contador}`,
  }

  aplicarMigraciones(core, [estructura, personas, auth, afiliacion, tesoreria, archivos, salidas])
  // personas depende de estructura y afiliacion de las dos, asi que se
  // construyen en ese orden: es el mismo cableado que hace crearServicios en la
  // raiz de composicion, a mano porque el test arma su propio contexto.
  const servicioDeEstructura = estructura.createServices(core, {})
  const servicioDePersonas = personas.createServices(core, { estructura: servicioDeEstructura })
  const servicioDeAfiliacion = afiliacion.createServices(core, {
    personas: servicioDePersonas,
    estructura: servicioDeEstructura,
  })
  // Lo que hace la raiz de composicion: sin esto, `archivos` no entrega nada
  // porque nadie reclama los archivos de salidas.
  autorizadores.salidas = async () => true
  const servicioDeArchivos = archivos.createServices(core, {})
  return {
    actor: null,
    alcance: null,
    sesionId: null,
    config: core.config,
    estructura: servicioDeEstructura,
    auth: auth.createServices(core, {
      personas: servicioDePersonas,
      estructura: servicioDeEstructura,
    }),
    personas: servicioDePersonas,
    afiliacion: servicioDeAfiliacion,
    tesoreria: tesoreria.createServices(core, {
      afiliacion: servicioDeAfiliacion,
      estructura: servicioDeEstructura,
    }),
    archivos: servicioDeArchivos,
    salidas: salidas.createServices(core, {
      personas: servicioDePersonas,
      estructura: servicioDeEstructura,
      archivos: servicioDeArchivos,
    }),
  } as Context
}

describe('sembrarEscenario', () => {
  test('siembra la diocesis entera pasando por los servicios publicos', async () => {
    // Que pase por los servicios y no por SQL es la propiedad que importa: los
    // datos del demo cruzan las mismas reglas que los reales, asi que es
    // imposible sembrar algo que el sistema consideraria invalido.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const arbol = await contexto.estructura.listarDistritos(alcanceSinLimites())
    expect(arbol).toHaveLength(4)
    expect(arbol.flatMap((distrito) => distrito.grupos)).toHaveLength(12)
  })

  test('deja al menos un grupo con las seis ramas y otro sin ninguna', async () => {
    // El demo existe para mirar pantallas: si todos los grupos fueran iguales
    // no mostraria ni el caso lleno ni el vacio, que son los que se rompen.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const todos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap(
      (d) => d.grupos,
    )
    expect(todos.some((grupo) => ramasDeLasUnidades(grupo.unidades).length === 6)).toBe(true)
    expect(todos.some((grupo) => grupo.unidades.length === 0)).toBe(true)
  })

  test('deja un grupo con dos tropas scout, que es lo que antes no se podia', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const todos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap(
      (d) => d.grupos,
    )
    const scouts = todos
      .find((grupo) => grupo.numero === 42)
      ?.unidades.filter((unidad) => unidad.rama === 'scouts')
    expect(scouts?.map((unidad) => unidad.sexo).sort()).toEqual(['femenina', 'masculina'])
  })

  test('siembra los cargos que un permiso de salida necesita para firmarse', async () => {
    // Los tres firmantes: jefe de grupo y director del grupo, y comisionado del
    // distrito al que ese grupo pertenece.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const grupos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap((d) =>
      d.grupos.map((grupo) => ({ ...grupo, distritoId: d.id })),
    )
    const g42 = grupos.find((grupo) => grupo.numero === 42)
    if (!g42) throw new Error('el escenario no tiene el grupo 42')
    const hoy = aFechaDeCalendario(new Date())

    for (const cargo of ['jefeDeGrupo', 'director'] as const) {
      expect((await contexto.personas.ocupantesDelCargo(cargo, g42.id, hoy)).length).toBe(1)
    }
    expect(
      (await contexto.personas.ocupantesDelCargo('comisionadoDeDistrito', g42.distritoId, hoy))
        .length,
    ).toBe(1)
  })

  test('dos grupos comparten el acta del evento y solo uno incorpora gente', async () => {
    const ctx = montarContexto()
    await sembrarEscenario(ctx, HORA)
    const hoy = aFechaDeCalendario(HORA)
    const grupos = (await ctx.estructura.listarDistritos(alcanceSinLimites())).flatMap((d) =>
      d.grupos.map((grupo) => ({ ...grupo, distritoId: d.id })),
    )
    const autoridad = (await ctx.personas.ocupantesDelCargo('jefeScoutDiocesano', null, hoy))[0]
    if (!autoridad) throw new Error('Falta la jefatura diocesana')
    const organizador = await ctx.estructura.expandirAlcance({
      personaId: autoridad.id,
      esAdministradorDesignado: false,
      estaElevado: false,
      roles: [{ rol: 'jefeScoutDiocesano', ambito: { tipo: 'diocesis', id: null } }],
    })
    const evento = await ctx.salidas.crearEvento(organizador, {
      nombre: 'Encuentro de la diócesis',
      lugar: 'Camping',
      direccion: 'Ruta 9',
      localidad: 'San Jorge',
      provincia: 'Buenos Aires',
      telefono: '5550100',
      responsableGeneral: 'Responsable general',
      desde: hoy,
      hasta: hoy,
    })

    async function participar(numero: number) {
      const grupo = grupos.find((uno) => uno.numero === numero)
      if (!grupo) throw new Error(`Falta el grupo ${numero}`)
      const actores = await Promise.all(
        (['jefeDeGrupo', 'director', 'comisionadoDeDistrito'] as const).map(async (cargo) => {
          const distrital = cargo === 'comisionadoDeDistrito'
          const id = distrital ? grupo.distritoId : grupo.id
          const titular = (await ctx.personas.ocupantesDelCargo(cargo, id, hoy))[0]
          if (!titular) throw new Error(`Falta ${cargo} del grupo ${numero}`)
          return {
            cargo,
            alcance: await ctx.estructura.expandirAlcance({
              personaId: titular.id,
              esAdministradorDesignado: false,
              estaElevado: false,
              roles: [
                {
                  rol: cargo === 'director' ? 'directorDeGrupo' : cargo,
                  ambito: { tipo: distrital ? 'distrito' : 'grupo', id },
                },
              ],
            }),
          }
        }),
      )
      const jefatura = actores[0]?.alcance
      if (!jefatura) throw new Error('Falta la jefatura')
      const aviso = await ctx.salidas.registrarAviso(jefatura, evento.id, grupo.id, true)
      if (!aviso) throw new Error('Falta el aviso')
      const permiso = await ctx.salidas.crearPermisoDeEvento(jefatura, grupo.id, aviso.id)
      await ctx.salidas.elegirUnidades(
        jefatura,
        permiso.id,
        grupo.unidades.map(({ id }) => id),
      )
      const participantes = await ctx.salidas.listarParticipantes(jefatura, permiso.id)
      const dirigente = participantes.find(({ marca }) => marca === 'dirigente')
      if (!dirigente) throw new Error(`Falta un dirigente del grupo ${numero}`)
      await ctx.salidas.elegirResponsable(jefatura, permiso.id, dirigente.personaId)
      const incorporable = participantes.find(({ marca }) => marca === 'beneficiario')
      if (incorporable)
        await ctx.salidas.quitarParticipante(jefatura, permiso.id, incorporable.personaId)
      await ctx.salidas.emitir(jefatura, permiso.id)
      for (const { cargo, alcance } of actores) {
        await ctx.salidas.firmarEnApp(alcance, permiso.id, cargo, {
          trazos: [
            [
              [0.2, 0.2],
              [0.6, 0.6],
            ],
          ],
        })
      }
      return { jefatura, permiso, incorporable }
    }

    const primero = await participar(42)
    const segundo = await participar(7)
    expect(
      (await ctx.salidas.estadoDeParticipaciones(organizador, evento.id)).map(
        ({ permisoFirmado }) => permisoFirmado,
      ),
    ).toEqual([true, true])
    const comun = await ctx.salidas.emitirActa(organizador, 'evento', evento.id, {
      sede: {
        lugar: 'Nueva sede',
        direccion: 'Ruta 10',
        localidad: 'San Jorge',
        provincia: 'Buenos Aires',
      },
    })
    const personaId = primero.incorporable?.personaId
    if (!personaId) throw new Error('Falta una persona por incorporar')
    const privada = await ctx.salidas.emitirActa(primero.jefatura, 'permiso', primero.permiso.id, {
      personaIds: [personaId],
    })
    for (const { jefatura, permiso } of [primero, segundo]) {
      const vigente = await ctx.salidas.datosVigentes(jefatura, permiso.id)
      expect(vigente.permiso.lugar).toBe('Nueva sede')
      expect(vigente.historial[0]?.archivoId).toBe(comun.archivoId)
      expect(await ctx.salidas.puedeVerArchivosDe(comun.id, jefatura, comun.archivoId)).toBe(true)
      expect((await ctx.salidas.obtenerPermiso(jefatura, permiso.id))?.lugar).toBe('Camping')
      expect(
        (await ctx.salidas.listarNominaVigente(jefatura, permiso.id)).some(
          (p) => p.personaId === personaId,
        ),
      ).toBe(permiso.id === primero.permiso.id)
    }
    expect(
      await ctx.salidas.puedeVerArchivosDe(privada.id, segundo.jefatura, privada.archivoId),
    ).toBe(false)
  })

  test('siembra el cargo de la diocesis, que no apunta a ninguna entidad', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const ocupantes = await contexto.personas.ocupantesDelCargo(
      'jefeScoutDiocesano',
      null,
      aFechaDeCalendario(new Date()),
    )
    expect(ocupantes.length).toBe(1)
  })

  test('el grupo cerrado conserva historia para que Administración pueda reabrirlo', async () => {
    // Ejercita el filtro de listarDistritos con datos sembrados por el demo,
    // no armados a mano en el test.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const todos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap(
      (d) => d.grupos,
    )
    expect(todos.some((grupo) => grupo.numero === 19)).toBe(false)
    const historicos = await contexto.estructura.listarDistritos(alcanceSinLimites(), true)
    const cerrado = historicos
      .flatMap((distrito) => distrito.grupos)
      .find((grupo) => grupo.numero === 19)
    expect(cerrado).toBeDefined()
    expect(cerrado?.cerradoEn && aFechaDeCalendario(cerrado.cerradoEn)).toBe('2024-08-24')
    if (!cerrado) throw new Error('el escenario no sembró el grupo cerrado')
    await expect(
      contexto.estructura.reabrirGrupo(alcanceSinLimites(), cerrado.id),
    ).resolves.toMatchObject({ cerradoEn: null })
  })

  test('el grupo que cambia de distrito conserva los dos períodos de historia', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const arbol = await contexto.estructura.listarDistritos(alcanceSinLimites(), true)
    const anterior = arbol.find((distrito) => distrito.numero === 1)
    const actual = arbol.find((distrito) => distrito.numero === 2)
    const grupo = arbol.flatMap((distrito) => distrito.grupos).find((uno) => uno.numero === 15)
    if (!anterior || !actual || !grupo) throw new Error('Falta la estructura del escenario.')

    const historia = (await contexto.estructura.historialDeDistritosDeGrupos()).filter(
      (tramo) => tramo.grupoId === grupo.id,
    )
    const hoy = aFechaDeCalendario(HORA)
    const ayer = aFechaDeCalendario(new Date(HORA.getTime() - 24 * 60 * 60 * 1000))
    expect(grupo.distritoId).toBe(actual.id)
    expect(historia).toEqual([
      { grupoId: grupo.id, distritoId: anterior.id, desde: '2000-01-01', hasta: ayer },
      { grupoId: grupo.id, distritoId: actual.id, desde: hoy, hasta: null },
    ])
  })

  test('deja declaraciones para mirar: la ordinaria vencida y una extraordinaria', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const grupos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap(
      (distrito) => distrito.grupos,
    )
    const grupo42 = grupos.find((grupo) => grupo.numero === 42)
    expect(grupo42).toBeDefined()

    const declaraciones = await contexto.afiliacion.listarDeclaraciones(grupo42?.id ?? '')
    // La ordinaria del 1 de mayo de 2026 y la extraordinaria del dia del reloj.
    expect(declaraciones.map((una) => una.fecha)).toEqual(['2026-08-27', '2026-05-01'])

    // En la ordinaria, que es la primera del periodo, todos son cobrables.
    const ordinaria = declaraciones[1]
    const nomina = await contexto.afiliacion.listarAfiliados(ordinaria?.id ?? '')
    expect(nomina).not.toHaveLength(0)
    expect(await contexto.afiliacion.listarACobrar(ordinaria?.id ?? '')).toEqual(nomina)

    // En la extraordinaria, la nomina es la misma y no hay nada que cobrar:
    // nadie ingreso entre mayo y agosto. Es el caso que la pantalla tiene que
    // saber dibujar.
    const extraordinaria = declaraciones[0]
    expect(await contexto.afiliacion.listarAfiliados(extraordinaria?.id ?? '')).toHaveLength(
      nomina.length,
    )
    expect(await contexto.afiliacion.listarACobrar(extraordinaria?.id ?? '')).toEqual([])
  })

  test('siembra igual los dos dias del anio que caen en una fecha ordinaria', async () => {
    // El 1 de mayo y el 1 de noviembre la ordinaria del grupo 42 ya lleva la
    // fecha de hoy, asi que la extraordinaria del escenario no puede emitirse.
    // Antes eso era un SQLiteError crudo y `bun run demo` no arrancaba.
    const contexto = montarContexto(new Date('2026-05-01T12:00:00Z'))
    await sembrarEscenario(contexto, HORA)

    const grupos = (await contexto.estructura.listarDistritos(alcanceSinLimites())).flatMap(
      (distrito) => distrito.grupos,
    )
    const grupo42 = grupos.find((grupo) => grupo.numero === 42)
    const declaraciones = await contexto.afiliacion.listarDeclaraciones(grupo42?.id ?? '')
    expect(declaraciones.map((una) => una.fecha)).toEqual(['2026-05-01'])
  })
})

describe('sembrarEscenario: personas', () => {
  test('siembra las catorce personas del grupo 42, el que tiene las seis ramas', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)
    const distritos = await contexto.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    expect(
      await contexto.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? ''),
    ).toHaveLength(14)
  })

  test('deja un documento para reincorporar y una ficha reincorporada con responsable', async () => {
    const ctx = montarContexto()
    await sembrarEscenario(ctx, HORA)
    const alcance = alcanceSinLimites()
    const grupos = (await ctx.estructura.listarDistritos(alcance)).flatMap((d) => d.grupos)
    const grupo = grupos.find(({ numero }) => numero === 7)
    if (!grupo) throw new Error('Falta el grupo San Jorge.')
    const baja = await ctx.personas.personaPorDocumento(alcance, 'dni', '55.004.701')
    const vuelta = await ctx.personas.personaPorDocumento(alcance, 'dni', '54.022.174')
    if (!baja || !vuelta) throw new Error('Faltan las fichas del ciclo de pertenencia.')
    expect(baja).toMatchObject({ nombres: 'Sofía', grupo: null })
    expect(vuelta).toMatchObject({ nombres: 'Mateo', grupo: { id: grupo.id } })
    const historicos = await ctx.personas.miembrosDelGrupo(grupo.id, '2026-04-01')
    expect(historicos.map(({ persona }) => persona.id)).toContain(vuelta.id)
    const hoy = await ctx.personas.listarPersonas(alcance, grupo.id)
    expect(hoy.map(({ id }) => id)).not.toContain(baja.id)
    expect(hoy.find(({ id }) => id === vuelta.id)).toMatchObject({
      responsable: 'Julián Zúñiga',
      pertenencia: { desde: aFechaDeCalendario(HORA) },
    })
  })

  test('las edades cubren el rango entero, de castores a adulto mayor', async () => {
    // Un demo donde todas las personas tienen la misma edad no muestra si la
    // pantalla aguanta el numero de un digito ni el de dos.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const distritos = await contexto.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    const anios = (
      await contexto.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? '')
    ).map((persona) => Number(persona.fechaDeNacimiento.slice(0, 4)))
    expect(Math.min(...anios)).toBeLessThan(1970)
    expect(Math.max(...anios)).toBeGreaterThan(2018)
  })

  test('hay al menos un pasaporte entre los DNI', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const distritos = await contexto.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    const tipos = (
      await contexto.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? '')
    ).map((persona) => persona.tipoDeDocumento)
    expect(tipos).toContain('pasaporte')
    expect(tipos).toContain('dni')
  })

  test('la primera de la lista es la del apellido con acento', async () => {
    // Ávila antes que Bustos: si el orden fuera por bytes, "Ávila" caeria
    // ultima. Es el test que ejercita Intl.Collator con datos del demo.
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const distritos = await contexto.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    const listadas = await contexto.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? '')
    expect(listadas[0]?.apellidos).toBe('Ávila')
    expect(listadas.at(-1)?.apellidos).toBe('Zaballa')
  })

  test('reparte las personas en grupos, con un grupo lleno y uno vacio', async () => {
    const ctx = montarContexto()
    await sembrarEscenario(ctx, HORA)
    const distritos = await ctx.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    const grupo88 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 88)

    // El 42 tiene las seis ramas abiertas: es el que ejercita la pantalla llena.
    expect(
      (await ctx.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? '')).length,
    ).toBeGreaterThan(8)
    // El 88 no abrio ninguna rama: la pantalla tiene que resolver "no hay ramas"
    // y "no hay personas" a la vez.
    expect(await ctx.personas.listarPersonas(alcanceSinLimites(), grupo88?.id ?? '')).toEqual([])
  })

  test('siembra un cargo vigente y uno vencido', async () => {
    const ctx = montarContexto()
    await sembrarEscenario(ctx, HORA)
    const distritos = await ctx.estructura.listarDistritos(alcanceSinLimites())
    const grupo42 = distritos.flatMap((d) => d.grupos).find((g) => g.numero === 42)
    const cargos = (
      await ctx.personas.listarPersonas(alcanceSinLimites(), grupo42?.id ?? '')
    ).flatMap((p) => p.cargos)

    // Los dos casos, para que estaVigente tenga con que trabajar en pantalla.
    expect(cargos.some((cargo) => cargo.hasta === null)).toBe(true)
    expect(cargos.some((cargo) => cargo.hasta !== null)).toBe(true)
  })

  test('siembra cuentas con pago parcial y saldo a favor', async () => {
    const ctx = montarContexto()
    await sembrarEscenario(ctx, HORA)

    const cuentas = await ctx.tesoreria.listarCuentas(alcanceSinLimites())
    expect(cuentas.some((cuenta) => cuenta.saldo > 0)).toBe(true)
    expect(cuentas.some((cuenta) => cuenta.saldo < 0)).toBe(true)
    expect((await ctx.tesoreria.resumenDePendientes(alcanceSinLimites())).cantidad).toBe(0)
  })
})

describe('perfiles del proveedor demo', () => {
  /** Lo que hace la ruta `/auth/demo/iniciar` + `/callback`: un clic. */
  async function entrarComo(contexto: Context, perfil: string) {
    const redirectUri = `http://demo.invalido/auth/demo/callback?perfil=${perfil}`
    const inicio = contexto.auth.iniciarLogin('demo', 'web', redirectUri)
    return await contexto.auth.completarLogin({
      transaccion: inicio.transaccion,
      stateRecibido: new URL(inicio.url).searchParams.get('state') ?? '',
      code: 'demo',
    })
  }

  /** La misma derivación que hace `crearContexto` por request. */
  async function alcanceDe(contexto: Context, secreto: string) {
    const sesion = await contexto.auth.resolverSesion(secreto)
    if (!sesion) throw new Error('La sesión demo no resolvió.')
    const actor = {
      personaId: sesion.personaId,
      roles: await contexto.personas.funcionesVigentes(sesion.personaId, aFechaDeCalendario(HORA)),
      esAdministradorDesignado: await contexto.auth.esAdministradorDesignado(sesion.personaId),
      estaElevado: sesion.estaElevada,
    }
    return { sesion, alcance: await contexto.estructura.expandirAlcance(actor) }
  }

  test('los cuatro perfiles entran de un clic y con permisos distintos', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const jefatura = await alcanceDe(contexto, (await entrarComo(contexto, 'jefatura')).secreto)
    const tesoreria = await alcanceDe(contexto, (await entrarComo(contexto, 'tesoreria')).secreto)

    // La jefatura ve su grupo; Tesorería no administra ninguno pero cobra.
    expect(jefatura.alcance.gruposVisibles).toHaveLength(1)
    expect(puedeRegistrarPagos(jefatura.alcance.actor)).toBe(false)
    expect(puedeRegistrarPagos(tesoreria.alcance.actor)).toBe(true)

    const secretaria = await alcanceDe(contexto, (await entrarComo(contexto, 'secretaria')).secreto)
    expect(
      puedeAdministrarPlantelDeGrupo(
        secretaria.alcance.actor,
        secretaria.alcance.gruposVisibles[0] ?? '',
      ),
    ).toBe(true)
  })

  test('el perfil demo entra con varias funciones para elegir', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const demo = await alcanceDe(contexto, (await entrarComo(contexto, 'demo')).secreto)
    const funciones = demo.alcance.actor.roles.map((una) => una.rol)

    // Tres historias de permisos que antes pedian tres logins distintos,
    // ahora adentro de una sola sesion.
    expect(funciones).toContain('jefeDeGrupo')
    expect(funciones).toContain('tesoreriaDiocesana')
    expect(funciones).toContain('administracionDiocesana')
    expect(puedeRegistrarPagos(demo.alcance.actor)).toBe(true)

    // Y hay mas de una entre las que elegir, que es lo que hace visible el
    // conmutador de rol de la cabecera. El dirigente de su grupo no cuenta:
    // se lo lleva puesto la jefatura del mismo grupo.
    const elegibles = rolesParaElegir(demo.alcance.actor)
    expect(elegibles).toHaveLength(3)
    expect(elegibles.map((una) => una.rol)).not.toContain('dirigente')
  })

  test('el administrador entra sin alcance global y se eleva con otro clic', async () => {
    const contexto = montarContexto()
    await sembrarEscenario(contexto, HORA)

    const entrada = await entrarComo(contexto, 'administrador')
    const ordinaria = await alcanceDe(contexto, entrada.secreto)
    expect(ordinaria.alcance.actor.esAdministradorDesignado).toBe(true)
    expect(ordinaria.alcance.esAdministrador).toBe(false)

    // La reautenticación es otro viaje completo por el proveedor, igual que
    // con Google: la sesión sola no alcanza.
    const redirectUri = 'http://demo.invalido/auth/demo/callback?perfil=administrador'
    const inicio = contexto.auth.iniciarLogin('demo', 'web', redirectUri)
    await contexto.auth.elevarSesion(entrada.sesionId, {
      transaccion: inicio.transaccion,
      stateRecibido: new URL(inicio.url).searchParams.get('state') ?? '',
      code: 'demo',
    })

    const elevada = await alcanceDe(contexto, entrada.secreto)
    expect(elevada.alcance.esAdministrador).toBe(true)
  })

  test('la elevación vence a los diez minutos y la sesión sobrevive', async () => {
    let ahora = HORA
    const contexto = montarContexto(() => ahora)
    await sembrarEscenario(contexto, HORA)
    const entrada = await entrarComo(contexto, 'administrador')
    const redirectUri = 'http://demo.invalido/auth/demo/callback?perfil=administrador'
    const inicio = contexto.auth.iniciarLogin('demo', 'web', redirectUri)
    await contexto.auth.elevarSesion(entrada.sesionId, {
      transaccion: inicio.transaccion,
      stateRecibido: new URL(inicio.url).searchParams.get('state') ?? '',
      code: 'demo',
    })
    expect((await contexto.auth.resolverSesion(entrada.secreto))?.estaElevada).toBe(true)

    // Once minutos despues la elevacion ya no vale, pero la sesion sigue
    // abierta: elevarse es temporal, entrar no.
    ahora = new Date(HORA.getTime() + 11 * 60 * 1000)
    const vencida = await contexto.auth.resolverSesion(entrada.secreto)
    expect(vencida).not.toBeNull()
    expect(vencida?.estaElevada).toBe(false)
  })

  test('fuera de demo el proveedor no existe', async () => {
    const contexto = montarContexto(HORA, 'produccion')
    expect(() =>
      contexto.auth.iniciarLogin(
        'demo',
        'web',
        'http://gps.test/auth/demo/callback?perfil=jefatura',
      ),
    ).toThrow()
  })
})
