import type { Alcance, Core } from '@gps/core'
import { ErrorDeNegocio } from '@gps/core/errores'
import { aFechaDeCalendario, esFechaDeCalendario } from '@gps/core/fechas'
import { and, eq, gte, isNotNull, isNull, lte, ne, or } from 'drizzle-orm'
import type {
  Distrito,
  DistritoConGrupos,
  Grupo,
  GrupoConUnidades,
  SexoDeUnidad,
  Unidad,
} from '../dominio/modelos'
import { puedeAdministrarEstructura, puedeAdministrarUnidades } from '../dominio/politicas'
import type { Estructura } from '../dominio/publico'
import { RAMAS, type Rama, ramaDelCatalogo } from '../dominio/ramas'
import {
  distritos,
  distritosDeGrupo,
  grupos,
  periodosDeDistrito,
  periodosDeGrupo,
  periodosDeUnidad,
  unidades,
} from './tablas'

/** Lo que este modulo hace, que es mas que lo que publica: ver Estructura en
 *  /dominio/publico.ts. `extends` es lo que hace que la implementacion no pueda
 *  quedar corta sin que TypeScript se entere. */
export interface ServicioDeEstructura extends Estructura {
  crearDistrito(
    alcance: Alcance,
    datos: { numero: number; zona: string },
    fechaDeApertura?: string,
  ): Promise<Distrito>
  cerrarDistrito(alcance: Alcance, distritoId: string): Promise<void>
  reabrirDistrito(alcance: Alcance, distritoId: string): Promise<Distrito>
  corregirDistrito(alcance: Alcance, distritoId: string, zona: string): Promise<Distrito>
  crearGrupo(
    alcance: Alcance,
    datos: { numero: number; nombre: string; distritoId: string },
    fechaDeApertura?: string,
  ): Promise<Grupo>
  cerrarGrupo(alcance: Alcance, grupoId: string, fechaHistorica?: string): Promise<void>
  reabrirGrupo(alcance: Alcance, grupoId: string): Promise<Grupo>
  corregirGrupo(alcance: Alcance, grupoId: string, nombre: string): Promise<Grupo>
  pasarGrupoDeDistrito(alcance: Alcance, grupoId: string, distritoId: string): Promise<Grupo>
  abrirUnidad(
    alcance: Alcance,
    datos: {
      grupoId: string
      rama: Rama
      sexo: SexoDeUnidad
      nombre: string
    },
    fechaDeApertura?: string,
  ): Promise<Unidad>
  reabrirUnidad(alcance: Alcance, unidadId: string): Promise<Unidad>
  renombrarUnidad(alcance: Alcance, unidadId: string, nombre: string): Promise<Unidad>
  unidadesCerradasDeGrupo(alcance: Alcance, grupoId: string): Promise<readonly Unidad[]>
  /** El arbol de la diocesis: distritos, grupos y unidades abiertas.
   *
   *  No se filtra por alcance, y es a proposito: es el directorio de la
   *  asociacion -que distritos hay, que grupos hay- y saberlo no revela nada
   *  de la gente de un grupo. Administración diocesana también recibe los
   *  cierres para poder reabrirlos. Los datos de un grupo -sus personas, su
   *  cuenta, sus salidas- si van por alcance, cada uno en su modulo.
   *
   *  Recibe `Alcance` igual porque lo inicia un usuario: la convencion vale
   *  aunque hoy no filtre, y el dia que algo de esto se restrinja el parametro
   *  ya esta donde tiene que estar. */
  listarDistritos(
    alcance: Alcance,
    incluirCerrados?: boolean,
  ): Promise<readonly DistritoConGrupos[]>
}

/** De menor a mayor edad y, dentro de una rama, por nombre: como las muestra
 *  la pantalla. Sin esto el orden seria el de insercion, que es un detalle de
 *  como se cargaron los datos.
 *
 *  Recorrer el catalogo ordena y filtra de una: una unidad de una rama que ya
 *  no esta en RAMAS no se muestra, en vez de colarse hasta el enum de GraphQL.
 *  Importa porque `rama: Rama!` es no nulo hasta arriba, asi que un id viejo
 *  -sacar una rama del catalogo esta descripto como cambio solo de codigo-
 *  anularia la query `distritos` entera: pantalla en blanco, no un grupo mal
 *  dibujado. */
const alfabeto = new Intl.Collator('es')

function ordenarPorCatalogo(deLasUnidades: readonly Unidad[]): Unidad[] {
  return RAMAS.flatMap((rama) =>
    deLasUnidades
      .filter((unidad) => unidad.rama === rama.id)
      .sort((una, otra) => alfabeto.compare(una.nombre, otra.nombre)),
  )
}

export class EstructuraDenegada extends ErrorDeNegocio {
  constructor() {
    super(
      'Sólo Administración diocesana o el administrador elevado pueden administrar la estructura.',
    )
  }
}

export class EstructuraInvalida extends ErrorDeNegocio {}

/** La unidad no se puede abrir: el nombre esta vacio, o la rama no existe. */
export class UnidadInvalida extends EstructuraInvalida {}

export class UnidadDenegada extends ErrorDeNegocio {
  constructor() {
    super(
      'Sólo la jefatura o la Secretaría de su grupo, o el administrador elevado, pueden administrar unidades.',
    )
  }
}

function exigirAdministracion(alcance: Alcance): void {
  if (!puedeAdministrarEstructura(alcance.actor)) throw new EstructuraDenegada()
}

function exigirAdministracionDeUnidades(alcance: Alcance, grupoId: string): void {
  if (!puedeAdministrarUnidades(alcance.actor, grupoId)) throw new UnidadDenegada()
}

function fechaInicialDeApertura(core: Core, fecha: string | undefined, ahora: Date): string {
  if (fecha === undefined) return aFechaDeCalendario(ahora)
  if (core.config.entorno !== 'demo') {
    throw new EstructuraInvalida(
      'La fecha histórica de apertura sólo se admite al sembrar el demo.',
    )
  }
  if (!esFechaDeCalendario(fecha) || fecha > aFechaDeCalendario(ahora)) {
    throw new EstructuraInvalida('La fecha de apertura debe ser válida y no futura.')
  }
  return fecha
}

// Sólo la siembra demo da una fecha; GraphQL siempre cierra con el reloj del servidor.
function fechaDeCierre(core: Core, fecha: string | undefined, inicio: string, ahora: Date) {
  if (fecha === undefined) return { fecha: aFechaDeCalendario(ahora), instante: ahora }
  if (core.config.entorno !== 'demo') {
    throw new EstructuraInvalida('La fecha histórica de cierre sólo se admite al sembrar el demo.')
  }
  const hoy = aFechaDeCalendario(ahora)
  if (!esFechaDeCalendario(fecha) || fecha < inicio || fecha > hoy) {
    throw new EstructuraInvalida(
      'La fecha de cierre debe ser válida, no anterior a la apertura ni futura.',
    )
  }
  return { fecha, instante: new Date(`${fecha}T12:00:00`) }
}

function diaAnterior(fecha: string): string {
  const [anio = 0, mes = 1, dia = 1] = fecha.split('-').map(Number)
  return new Date(Date.UTC(anio, mes - 1, dia - 1)).toISOString().slice(0, 10)
}

/** Los metodos devuelven Promise aunque el driver de SQLite sea sincrono: es
 *  la costura que deja pasar a Postgres o a un driver asincrono en el
 *  telefono sin tocar a ningun consumidor. */
export function crearServicioDeEstructura(core: Core): ServicioDeEstructura {
  async function crearUnidad(
    alcance: Alcance,
    datos: { grupoId: string; rama: Rama; sexo: SexoDeUnidad; nombre: string },
    modo: 'plantel' | 'puestaEnMarcha',
    fechaDeApertura?: string,
  ): Promise<Unidad> {
    if (modo === 'plantel') exigirAdministracionDeUnidades(alcance, datos.grupoId)
    else exigirAdministracion(alcance)
    const nombre = datos.nombre.trim()
    if (nombre === '') throw new UnidadInvalida('La unidad necesita un nombre.')
    if (ramaDelCatalogo(datos.rama) === undefined) {
      throw new UnidadInvalida(`La rama ${datos.rama} no existe.`)
    }
    // La clave no verifica que el grupo siga abierto.
    const abierto = core.bd
      .select({ id: grupos.id })
      .from(grupos)
      .where(and(eq(grupos.id, datos.grupoId), isNull(grupos.cerradoEn)))
      .get()
    if (!abierto) throw new UnidadInvalida('El grupo no existe o esta cerrado.')
    const existente = core.bd
      .select()
      .from(unidades)
      .where(
        and(
          eq(unidades.grupoId, datos.grupoId),
          eq(unidades.rama, datos.rama),
          eq(unidades.nombre, nombre),
        ),
      )
      .get()
    if (existente) {
      throw new UnidadInvalida(
        existente.cerradaEn
          ? `La unidad ${nombre} está cerrada; reabrila en vez de crearla de nuevo.`
          : `Ya existe una unidad abierta llamada ${nombre}.`,
      )
    }

    const ahora = core.reloj.ahora()
    const fecha = fechaInicialDeApertura(core, fechaDeApertura, ahora)
    const unidad = {
      id: core.nuevoId('unidad'),
      ...datos,
      nombre,
      cerradaEn: null,
      creadoEn: ahora,
      actualizadoEn: ahora,
    }
    core.bd.transaction((tx) => {
      tx.insert(unidades).values(unidad).run()
      tx.insert(periodosDeUnidad).values({ unidadId: unidad.id, desde: fecha, hasta: null }).run()
      core.auditoria.registrar(
        {
          actorPersonaId: alcance.actor.personaId,
          modulo: 'estructura',
          accion: 'abrirUnidad',
          elevado: alcance.actor.estaElevado,
          grupoId: unidad.grupoId,
          entidadTipo: 'unidad',
          entidadId: unidad.id,
          resumen: { rama: unidad.rama, sexo: unidad.sexo, nombre: unidad.nombre, desde: fecha },
        },
        tx,
      )
    })
    return unidad
  }

  return {
    async expandirAlcance(actor) {
      const todosLosDistritos = () =>
        core.bd
          .select({ id: distritos.id })
          .from(distritos)
          .where(isNull(distritos.cerradoEn))
          .all()
          .map(({ id }) => id)
      const todosLosGrupos = () =>
        core.bd
          .select({ id: grupos.id })
          .from(grupos)
          .where(isNull(grupos.cerradoEn))
          .all()
          .map(({ id }) => id)

      if (actor.estaElevado) {
        return {
          actor,
          distritosVisibles: todosLosDistritos(),
          gruposVisibles: todosLosGrupos(),
          esAdministrador: true,
        }
      }

      const distritosVisibles = new Set<string>()
      const gruposVisibles = new Set<string>()
      for (const { ambito } of actor.roles) {
        if (ambito.tipo === 'grupo' && ambito.id) gruposVisibles.add(ambito.id)
        if (ambito.tipo === 'distrito' && ambito.id) distritosVisibles.add(ambito.id)
        if (ambito.tipo === 'diocesis') {
          for (const id of todosLosDistritos()) distritosVisibles.add(id)
          for (const id of todosLosGrupos()) gruposVisibles.add(id)
        }
      }
      if (distritosVisibles.size > 0) {
        const filas = core.bd
          .select({ id: grupos.id, distritoId: grupos.distritoId })
          .from(grupos)
          .where(isNull(grupos.cerradoEn))
          .all()
        for (const grupo of filas) {
          if (distritosVisibles.has(grupo.distritoId)) gruposVisibles.add(grupo.id)
        }
      }
      return {
        actor,
        distritosVisibles: [...distritosVisibles],
        gruposVisibles: [...gruposVisibles],
        esAdministrador: false,
      }
    },

    async crearDistrito(alcance, datos, fechaDeApertura) {
      exigirAdministracion(alcance)
      const zona = datos.zona.trim()
      if (!zona) throw new EstructuraInvalida('El distrito necesita una zona.')
      const existente = core.bd
        .select()
        .from(distritos)
        .where(eq(distritos.numero, datos.numero))
        .get()
      if (existente) {
        throw new EstructuraInvalida(
          existente.cerradoEn
            ? `El distrito ${datos.numero} ya está cerrado; reabrilo en vez de crear otro.`
            : `Ya existe el distrito ${datos.numero}.`,
        )
      }
      const ahora = core.reloj.ahora()
      const fecha = fechaInicialDeApertura(core, fechaDeApertura, ahora)
      const distrito = {
        id: core.nuevoId('distrito'),
        numero: datos.numero,
        zona,
        cerradoEn: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }
      core.bd.transaction((tx) => {
        tx.insert(distritos).values(distrito).run()
        tx.insert(periodosDeDistrito)
          .values({ distritoId: distrito.id, desde: fecha, hasta: null })
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'crearDistrito',
            elevado: alcance.actor.estaElevado,
            entidadTipo: 'distrito',
            entidadId: distrito.id,
            resumen: { numero: distrito.numero, zona: distrito.zona, desde: fecha },
          },
          tx,
        )
      })
      return distrito
    },

    async cerrarDistrito(alcance, distritoId) {
      exigirAdministracion(alcance)
      const distrito = core.bd.select().from(distritos).where(eq(distritos.id, distritoId)).get()
      if (!distrito || distrito.cerradoEn) {
        throw new EstructuraInvalida('El distrito no existe o ya está cerrado.')
      }
      const grupoAbierto = core.bd
        .select({ id: grupos.id })
        .from(grupos)
        .where(and(eq(grupos.distritoId, distritoId), isNull(grupos.cerradoEn)))
        .get()
      if (grupoAbierto) {
        throw new EstructuraInvalida('No se puede cerrar un distrito que tiene grupos abiertos.')
      }

      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      core.bd.transaction((tx) => {
        tx.update(distritos)
          .set({ cerradoEn: ahora, actualizadoEn: ahora })
          .where(eq(distritos.id, distritoId))
          .run()
        tx.update(periodosDeDistrito)
          .set({ hasta: fecha })
          .where(
            and(eq(periodosDeDistrito.distritoId, distritoId), isNull(periodosDeDistrito.hasta)),
          )
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'cerrarDistrito',
            elevado: alcance.actor.estaElevado,
            entidadTipo: 'distrito',
            entidadId: distritoId,
            resumen: { numero: distrito.numero },
          },
          tx,
        )
      })
      try {
        await core.eventos.publicar('DistritoCerrado', { distritoId, fecha })
      } catch (error) {
        core.logger.error('No se pudo procesar DistritoCerrado', {
          distritoId,
          motivo: error instanceof Error ? error.message : String(error),
        })
      }
    },

    async reabrirDistrito(alcance, distritoId) {
      exigirAdministracion(alcance)
      const distrito = core.bd.select().from(distritos).where(eq(distritos.id, distritoId)).get()
      if (!distrito?.cerradoEn)
        throw new EstructuraInvalida('El distrito no existe o está abierto.')
      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      if (fecha <= aFechaDeCalendario(distrito.cerradoEn)) {
        throw new EstructuraInvalida('El distrito no se puede reabrir el mismo día de su cierre.')
      }
      const reabierto = { ...distrito, cerradoEn: null, actualizadoEn: ahora }
      core.bd.transaction((tx) => {
        tx.update(distritos)
          .set({ cerradoEn: null, actualizadoEn: ahora })
          .where(eq(distritos.id, distritoId))
          .run()
        tx.insert(periodosDeDistrito).values({ distritoId, desde: fecha, hasta: null }).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'reabrirDistrito',
            elevado: alcance.actor.estaElevado,
            entidadTipo: 'distrito',
            entidadId: distritoId,
            resumen: { numero: distrito.numero },
          },
          tx,
        )
      })
      return reabierto
    },

    async corregirDistrito(alcance, distritoId, zona) {
      exigirAdministracion(alcance)
      const distrito = core.bd.select().from(distritos).where(eq(distritos.id, distritoId)).get()
      if (!distrito) throw new EstructuraInvalida('El distrito no existe.')
      const corregida = zona.trim()
      if (!corregida) throw new EstructuraInvalida('El distrito necesita una zona.')
      if (corregida === distrito.zona) return distrito

      const ahora = core.reloj.ahora()
      core.bd.transaction((tx) => {
        tx.update(distritos)
          .set({ zona: corregida, actualizadoEn: ahora })
          .where(eq(distritos.id, distritoId))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'corregirDistrito',
            elevado: alcance.actor.estaElevado,
            entidadTipo: 'distrito',
            entidadId: distritoId,
            cambios: [{ campo: 'zona', anterior: distrito.zona, nuevo: corregida }],
          },
          tx,
        )
      })
      return { ...distrito, zona: corregida, actualizadoEn: ahora }
    },

    async crearGrupo(alcance, datos, fechaDeApertura) {
      exigirAdministracion(alcance)
      const nombre = datos.nombre.trim()
      if (!nombre) throw new EstructuraInvalida('El grupo necesita un nombre.')
      const existente = core.bd.select().from(grupos).where(eq(grupos.numero, datos.numero)).get()
      if (existente) {
        throw new EstructuraInvalida(
          existente.cerradoEn
            ? `El grupo ${datos.numero} ya está cerrado; reabrilo en vez de crear otro.`
            : `Ya existe el grupo ${datos.numero}.`,
        )
      }
      const distrito = core.bd
        .select({ id: distritos.id })
        .from(distritos)
        .where(and(eq(distritos.id, datos.distritoId), isNull(distritos.cerradoEn)))
        .get()
      if (!distrito) throw new EstructuraInvalida('El distrito no existe o está cerrado.')

      const ahora = core.reloj.ahora()
      const fecha = fechaInicialDeApertura(core, fechaDeApertura, ahora)
      const grupo = {
        id: core.nuevoId('grupo'),
        numero: datos.numero,
        nombre,
        distritoId: datos.distritoId,
        cerradoEn: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }
      core.bd.transaction((tx) => {
        tx.insert(grupos).values(grupo).run()
        tx.insert(periodosDeGrupo).values({ grupoId: grupo.id, desde: fecha, hasta: null }).run()
        tx.insert(distritosDeGrupo)
          .values({ grupoId: grupo.id, distritoId: grupo.distritoId, desde: fecha, hasta: null })
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'crearGrupo',
            elevado: alcance.actor.estaElevado,
            grupoId: grupo.id,
            entidadTipo: 'grupo',
            entidadId: grupo.id,
            resumen: {
              numero: grupo.numero,
              nombre: grupo.nombre,
              distritoId: grupo.distritoId,
              desde: fecha,
            },
          },
          tx,
        )
      })
      return grupo
    },

    async cerrarGrupo(alcance, grupoId, fechaHistorica) {
      exigirAdministracion(alcance)
      const grupo = core.bd.select().from(grupos).where(eq(grupos.id, grupoId)).get()
      if (!grupo || grupo.cerradoEn) {
        throw new EstructuraInvalida('El grupo no existe o ya está cerrado.')
      }
      const periodo = core.bd
        .select()
        .from(periodosDeGrupo)
        .where(and(eq(periodosDeGrupo.grupoId, grupoId), isNull(periodosDeGrupo.hasta)))
        .get()
      if (!periodo) throw new EstructuraInvalida('El grupo no tiene un período abierto.')
      const tramoDistrito = core.bd
        .select()
        .from(distritosDeGrupo)
        .where(and(eq(distritosDeGrupo.grupoId, grupoId), isNull(distritosDeGrupo.hasta)))
        .get()
      if (!tramoDistrito) throw new EstructuraInvalida('El grupo no tiene un distrito vigente.')
      const unidadesAbiertas = core.bd
        .select({ id: unidades.id })
        .from(unidades)
        .where(and(eq(unidades.grupoId, grupoId), isNull(unidades.cerradaEn)))
        .all()

      const ahora = core.reloj.ahora()
      const { fecha, instante } = fechaDeCierre(core, fechaHistorica, periodo.desde, ahora)
      core.bd.transaction((tx) => {
        tx.update(grupos)
          .set({ cerradoEn: instante, actualizadoEn: ahora })
          .where(eq(grupos.id, grupoId))
          .run()
        tx.update(periodosDeGrupo)
          .set({ hasta: fecha })
          .where(and(eq(periodosDeGrupo.grupoId, grupoId), isNull(periodosDeGrupo.hasta)))
          .run()
        tx.update(distritosDeGrupo)
          .set({ hasta: fecha })
          .where(and(eq(distritosDeGrupo.grupoId, grupoId), isNull(distritosDeGrupo.hasta)))
          .run()
        tx.update(unidades)
          .set({ cerradaEn: instante, actualizadoEn: ahora })
          .where(and(eq(unidades.grupoId, grupoId), isNull(unidades.cerradaEn)))
          .run()
        for (const unidad of unidadesAbiertas) {
          tx.update(periodosDeUnidad)
            .set({ hasta: fecha })
            .where(and(eq(periodosDeUnidad.unidadId, unidad.id), isNull(periodosDeUnidad.hasta)))
            .run()
        }
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'cerrarGrupo',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'grupo',
            entidadId: grupoId,
            resumen: { numero: grupo.numero, fecha },
          },
          tx,
        )
      })
      try {
        await core.eventos.publicar('GrupoCerrado', { grupoId, fecha })
      } catch (error) {
        core.logger.error('No se pudo procesar GrupoCerrado', {
          grupoId,
          motivo: error instanceof Error ? error.message : String(error),
        })
      }
    },

    async reabrirGrupo(alcance, grupoId) {
      exigirAdministracion(alcance)
      const grupo = core.bd.select().from(grupos).where(eq(grupos.id, grupoId)).get()
      if (!grupo?.cerradoEn) throw new EstructuraInvalida('El grupo no existe o está abierto.')
      const distritoAbierto = core.bd
        .select({ id: distritos.id })
        .from(distritos)
        .where(and(eq(distritos.id, grupo.distritoId), isNull(distritos.cerradoEn)))
        .get()
      if (!distritoAbierto) throw new EstructuraInvalida('Reabrí primero el distrito del grupo.')
      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      if (fecha <= aFechaDeCalendario(grupo.cerradoEn)) {
        throw new EstructuraInvalida('El grupo no se puede reabrir el mismo día de su cierre.')
      }
      const reabierto = { ...grupo, cerradoEn: null, actualizadoEn: ahora }
      core.bd.transaction((tx) => {
        tx.update(grupos)
          .set({ cerradoEn: null, actualizadoEn: ahora })
          .where(eq(grupos.id, grupoId))
          .run()
        tx.insert(periodosDeGrupo).values({ grupoId, desde: fecha, hasta: null }).run()
        tx.insert(distritosDeGrupo)
          .values({ grupoId, distritoId: grupo.distritoId, desde: fecha, hasta: null })
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'reabrirGrupo',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'grupo',
            entidadId: grupoId,
            resumen: { numero: grupo.numero },
          },
          tx,
        )
      })
      return reabierto
    },

    async corregirGrupo(alcance, grupoId, nombre) {
      exigirAdministracion(alcance)
      const grupo = core.bd.select().from(grupos).where(eq(grupos.id, grupoId)).get()
      if (!grupo) throw new EstructuraInvalida('El grupo no existe.')
      const corregido = nombre.trim()
      if (!corregido) throw new EstructuraInvalida('El grupo necesita un nombre.')
      if (corregido === grupo.nombre) return grupo

      const ahora = core.reloj.ahora()
      core.bd.transaction((tx) => {
        tx.update(grupos)
          .set({ nombre: corregido, actualizadoEn: ahora })
          .where(eq(grupos.id, grupoId))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'corregirGrupo',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'grupo',
            entidadId: grupoId,
            cambios: [{ campo: 'nombre', anterior: grupo.nombre, nuevo: corregido }],
          },
          tx,
        )
      })
      return { ...grupo, nombre: corregido, actualizadoEn: ahora }
    },

    async pasarGrupoDeDistrito(alcance, grupoId, distritoId) {
      exigirAdministracion(alcance)
      const grupo = core.bd.select().from(grupos).where(eq(grupos.id, grupoId)).get()
      if (!grupo || grupo.cerradoEn)
        throw new EstructuraInvalida('El grupo no existe o está cerrado.')
      if (grupo.distritoId === distritoId) {
        throw new EstructuraInvalida('El grupo ya pertenece a ese distrito.')
      }
      const destino = core.bd
        .select({ id: distritos.id })
        .from(distritos)
        .where(and(eq(distritos.id, distritoId), isNull(distritos.cerradoEn)))
        .get()
      if (!destino) throw new EstructuraInvalida('El distrito de destino no existe o está cerrado.')
      const tramo = core.bd
        .select()
        .from(distritosDeGrupo)
        .where(and(eq(distritosDeGrupo.grupoId, grupoId), isNull(distritosDeGrupo.hasta)))
        .get()
      if (!tramo || tramo.distritoId !== grupo.distritoId) {
        throw new EstructuraInvalida('No se encontró el distrito vigente del grupo.')
      }

      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      if (fecha < tramo.desde)
        throw new EstructuraInvalida('La fecha del pase precede al período vigente.')
      const actualizado = { ...grupo, distritoId, actualizadoEn: ahora }
      core.bd.transaction((tx) => {
        tx.update(grupos)
          .set({ distritoId, actualizadoEn: ahora })
          .where(eq(grupos.id, grupoId))
          .run()
        if (fecha === tramo.desde) {
          tx.update(distritosDeGrupo)
            .set({ distritoId })
            .where(
              and(eq(distritosDeGrupo.grupoId, grupoId), eq(distritosDeGrupo.desde, tramo.desde)),
            )
            .run()
        } else {
          tx.update(distritosDeGrupo)
            .set({ hasta: diaAnterior(fecha) })
            .where(
              and(eq(distritosDeGrupo.grupoId, grupoId), eq(distritosDeGrupo.desde, tramo.desde)),
            )
            .run()
          tx.insert(distritosDeGrupo)
            .values({ grupoId, distritoId, desde: fecha, hasta: null })
            .run()
        }
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'pasarGrupoDeDistrito',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'grupo',
            entidadId: grupoId,
            cambios: [{ campo: 'distritoId', anterior: grupo.distritoId, nuevo: distritoId }],
          },
          tx,
        )
      })
      return actualizado
    },

    async abrirUnidad(alcance, datos, fechaDeApertura) {
      return crearUnidad(alcance, datos, 'plantel', fechaDeApertura)
    },

    async abrirUnidadParaPuestaEnMarcha(alcance, datos) {
      return crearUnidad(alcance, datos, 'puestaEnMarcha')
    },

    async cerrarUnidad(alcance, grupoId, unidadId) {
      exigirAdministracionDeUnidades(alcance, grupoId)
      const unidad = core.bd.select().from(unidades).where(eq(unidades.id, unidadId)).get()
      if (!unidad || unidad.grupoId !== grupoId || unidad.cerradaEn) {
        throw new UnidadInvalida('La unidad no existe o ya está cerrada.')
      }
      const grupoAbierto = core.bd
        .select({ id: grupos.id })
        .from(grupos)
        .where(and(eq(grupos.id, grupoId), isNull(grupos.cerradoEn)))
        .get()
      if (!grupoAbierto) throw new UnidadInvalida('El grupo no existe o está cerrado.')
      const periodo = core.bd
        .select()
        .from(periodosDeUnidad)
        .where(and(eq(periodosDeUnidad.unidadId, unidadId), isNull(periodosDeUnidad.hasta)))
        .get()
      if (!periodo) throw new UnidadInvalida('La unidad no tiene un período abierto.')

      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      if (fecha < periodo.desde) {
        throw new UnidadInvalida('La fecha de cierre no puede preceder a la apertura.')
      }
      core.bd.transaction((tx) => {
        tx.update(unidades)
          .set({ cerradaEn: ahora, actualizadoEn: ahora })
          .where(eq(unidades.id, unidadId))
          .run()
        tx.update(periodosDeUnidad)
          .set({ hasta: fecha })
          .where(and(eq(periodosDeUnidad.unidadId, unidadId), isNull(periodosDeUnidad.hasta)))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'cerrarUnidad',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'unidad',
            entidadId: unidadId,
            resumen: { rama: unidad.rama, nombre: unidad.nombre },
          },
          tx,
        )
      })
    },

    async reabrirUnidad(alcance, unidadId) {
      const unidad = core.bd.select().from(unidades).where(eq(unidades.id, unidadId)).get()
      if (!unidad?.cerradaEn) throw new UnidadInvalida('La unidad no existe o está abierta.')
      exigirAdministracionDeUnidades(alcance, unidad.grupoId)
      const grupoAbierto = core.bd
        .select({ id: grupos.id })
        .from(grupos)
        .where(and(eq(grupos.id, unidad.grupoId), isNull(grupos.cerradoEn)))
        .get()
      if (!grupoAbierto) throw new UnidadInvalida('El grupo no existe o está cerrado.')

      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      if (fecha <= aFechaDeCalendario(unidad.cerradaEn)) {
        throw new UnidadInvalida('La unidad no se puede reabrir el mismo día de su cierre.')
      }
      const reabierta = { ...unidad, cerradaEn: null, actualizadoEn: ahora }
      core.bd.transaction((tx) => {
        tx.update(unidades)
          .set({ cerradaEn: null, actualizadoEn: ahora })
          .where(eq(unidades.id, unidadId))
          .run()
        tx.insert(periodosDeUnidad).values({ unidadId, desde: fecha, hasta: null }).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'reabrirUnidad',
            elevado: alcance.actor.estaElevado,
            grupoId: unidad.grupoId,
            entidadTipo: 'unidad',
            entidadId: unidadId,
            resumen: { rama: unidad.rama, nombre: unidad.nombre },
          },
          tx,
        )
      })
      return reabierta
    },

    async renombrarUnidad(alcance, unidadId, nombre) {
      const unidad = core.bd.select().from(unidades).where(eq(unidades.id, unidadId)).get()
      if (!unidad) throw new UnidadInvalida('La unidad no existe.')
      exigirAdministracionDeUnidades(alcance, unidad.grupoId)
      const corregido = nombre.trim()
      if (!corregido) throw new UnidadInvalida('La unidad necesita un nombre.')
      if (corregido === unidad.nombre) return unidad

      const existente = core.bd
        .select()
        .from(unidades)
        .where(
          and(
            eq(unidades.grupoId, unidad.grupoId),
            eq(unidades.rama, unidad.rama),
            eq(unidades.nombre, corregido),
            ne(unidades.id, unidadId),
          ),
        )
        .get()
      if (existente) {
        throw new UnidadInvalida(
          existente.cerradaEn
            ? `La unidad ${corregido} está cerrada; reabrila en vez de usar ese nombre.`
            : `Ya existe una unidad llamada ${corregido} en esta rama.`,
        )
      }

      const ahora = core.reloj.ahora()
      const renombrada = { ...unidad, nombre: corregido, actualizadoEn: ahora }
      core.bd.transaction((tx) => {
        tx.update(unidades)
          .set({ nombre: corregido, actualizadoEn: ahora })
          .where(eq(unidades.id, unidadId))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'estructura',
            accion: 'renombrarUnidad',
            elevado: alcance.actor.estaElevado,
            grupoId: unidad.grupoId,
            entidadTipo: 'unidad',
            entidadId: unidadId,
            cambios: [{ campo: 'nombre', anterior: unidad.nombre, nuevo: corregido }],
          },
          tx,
        )
      })
      return renombrada
    },

    async obtenerGrupo(grupoId) {
      const grupo = core.bd
        .select()
        .from(grupos)
        .where(and(eq(grupos.id, grupoId), isNull(grupos.cerradoEn)))
        .get()
      if (!grupo) return null

      const filas = core.bd
        .select()
        .from(unidades)
        .where(and(eq(unidades.grupoId, grupoId), isNull(unidades.cerradaEn)))
        .all()
      return { ...grupo, unidades: ordenarPorCatalogo(filas) }
    },

    async unidadesCerradasDeGrupo(alcance, grupoId) {
      exigirAdministracionDeUnidades(alcance, grupoId)
      const grupo = core.bd
        .select({ id: grupos.id })
        .from(grupos)
        .where(and(eq(grupos.id, grupoId), isNull(grupos.cerradoEn)))
        .get()
      if (!grupo) throw new UnidadInvalida('El grupo no existe o está cerrado.')
      return ordenarPorCatalogo(
        core.bd
          .select()
          .from(unidades)
          .where(and(eq(unidades.grupoId, grupoId), isNotNull(unidades.cerradaEn)))
          .all(),
      )
    },

    async listarGrupos() {
      return core.bd.select().from(grupos).orderBy(grupos.numero).all()
    },

    async listarDistritosSinGrupos() {
      return core.bd.select().from(distritos).orderBy(distritos.numero).all()
    },

    async historialDeDistritosDeGrupos() {
      return core.bd
        .select()
        .from(distritosDeGrupo)
        .orderBy(distritosDeGrupo.grupoId, distritosDeGrupo.desde)
        .all()
    },

    async listarDistritos(alcance, incluirCerrados = false) {
      // Administración puede pedir los cierres para reabrirlos; el directorio
      // normal, incluso para ella, sigue mostrando sólo lo vigente.
      const administra = incluirCerrados && puedeAdministrarEstructura(alcance.actor)
      // Tres consultas y el arbol se arma en memoria. Con la cantidad de
      // distritos y grupos de una diocesis alcanza de sobra; si algun dia deja
      // de alcanzar, se arregla aca y en ningun otro lado.
      const filasDistritos = core.bd
        .select()
        .from(distritos)
        .orderBy(distritos.numero)
        .all()
        .filter((distrito) => administra || distrito.cerradoEn === null)
      const filasGrupos = core.bd
        .select()
        .from(grupos)
        .orderBy(grupos.numero)
        .all()
        .filter((grupo) => administra || grupo.cerradoEn === null)
      const filasUnidades = core.bd.select().from(unidades).where(isNull(unidades.cerradaEn)).all()

      const unidadesPorGrupo = new Map<string, Unidad[]>()
      for (const fila of filasUnidades) {
        const abiertas = unidadesPorGrupo.get(fila.grupoId) ?? []
        abiertas.push(fila)
        unidadesPorGrupo.set(fila.grupoId, abiertas)
      }

      const gruposPorDistrito = new Map<string, GrupoConUnidades[]>()
      for (const grupo of filasGrupos) {
        const delDistrito = gruposPorDistrito.get(grupo.distritoId) ?? []
        delDistrito.push({
          ...grupo,
          unidades: ordenarPorCatalogo(unidadesPorGrupo.get(grupo.id) ?? []),
        })
        gruposPorDistrito.set(grupo.distritoId, delDistrito)
      }

      return filasDistritos.map((distrito) => ({
        ...distrito,
        grupos: gruposPorDistrito.get(distrito.id) ?? [],
      }))
    },

    async distritoEstaAbierto(distritoId) {
      return (
        core.bd
          .select({ id: distritos.id })
          .from(distritos)
          .where(and(eq(distritos.id, distritoId), isNull(distritos.cerradoEn)))
          .get() !== undefined
      )
    },

    async gruposAbiertosEn(fecha) {
      const filas = core.bd
        .select({ grupoId: periodosDeGrupo.grupoId })
        .from(periodosDeGrupo)
        .where(
          and(
            lte(periodosDeGrupo.desde, fecha),
            or(isNull(periodosDeGrupo.hasta), gte(periodosDeGrupo.hasta, fecha)),
          ),
        )
        .all()
      return new Set(filas.map(({ grupoId }) => grupoId))
    },
  }
}
