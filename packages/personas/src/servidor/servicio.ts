import {
  type Actor,
  type Alcance,
  type Bd,
  type Core,
  crearRegistradorDeLecturas,
  type RolConAmbito,
} from '@gps/core'
import { ErrorDeNegocio } from '@gps/core/errores'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { type Estructura, puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { and, eq, gte, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm'
import { ambitoDelCargo, nombreDelCargo, type TipoDeCargo } from '../dominio/cargos'
import type { Categoria } from '../dominio/categorias'
import { nombreDelTipo, normalizarNumero, type TipoDeDocumento } from '../dominio/documentos'
import type { IntegranteDeEquipo, TipoDeEquipo } from '../dominio/equipos'
import type { DatosDePersona, Persona } from '../dominio/modelos'
import { type Pase, validarPase } from '../dominio/pases'
import { estaAnulada, validarBaja, validarCambioDeCategoria } from '../dominio/pertenencia'
import {
  puedeAdministrarEquiposDiocesanos,
  puedeAdministrarPlantelDeGrupo,
  puedeBuscarPorDocumento,
  puedeVerPersonasDelGrupo,
} from '../dominio/politicas'
import type { Personas } from '../dominio/publico'
import {
  type Problema,
  validarDocumento,
  validarIngreso,
  validarPersona,
} from '../dominio/validaciones'
import type {
  Cargo,
  DatosDeIngreso,
  DatosDePuestaEnMarcha,
  JefeDeGrupo,
  PersonaConVinculos,
  Pertenencia,
} from '../dominio/vinculos'
import { validarCambioDeUnidad } from '../dominio/vinculos'
import {
  equipos,
  integrantesDeEquipo,
  personas,
  pertenencias,
  cargos as tablaDeCargos,
} from './tablas'

/** Los datos del alta no pasan las reglas de /dominio. Lleva los problemas
 *  adentro para que el formulario los marque campo por campo. */
export class DatosInvalidos extends ErrorDeNegocio {
  readonly problemas: readonly Problema[]

  constructor(problemas: readonly Problema[]) {
    super(problemas.map((problema) => problema.mensaje).join(' '), 'DATOS_INVALIDOS', {
      problemas,
    })
    this.problemas = problemas
  }
}

/** Ya hay una persona con ese documento. */
export class DocumentoDuplicado extends ErrorDeNegocio {
  constructor(tipo: TipoDeDocumento, numero: string) {
    super(`Ya hay una persona cargada con ${nombreDelTipo(tipo)} ${numero}.`, 'DOCUMENTO_DUPLICADO')
  }
}

class AltaDuplicada extends ErrorDeNegocio {
  constructor(grupoActualId: string | null, grupoDestinoId: string) {
    if (grupoActualId === null) {
      super(
        'La persona ya tiene ficha y no pertenece a un grupo. Podés reincorporarla.',
        'DOCUMENTO_SIN_GRUPO',
      )
    } else if (grupoActualId === grupoDestinoId) {
      super('La persona ya pertenece a este grupo.', 'DOCUMENTO_EN_ESTE_GRUPO')
    } else {
      super(
        'La persona pertenece a otro grupo. Corresponde pedir un pase entre grupos.',
        'DOCUMENTO_EN_OTRO_GRUPO',
      )
    }
  }
}

/** El grupo del ingreso no existe, o esta cerrado. */
export class GrupoInexistente extends ErrorDeNegocio {
  constructor(grupoId: string) {
    super('El grupo al que se quiere inscribir no existe o está cerrado.', 'GRUPO_INEXISTENTE')
    this.grupoId = grupoId
  }
  readonly grupoId: string
}

export class UnidadConPersonas extends ErrorDeNegocio {
  constructor() {
    super('No se puede cerrar una unidad que tiene personas con pertenencia vigente.')
  }
}

/** El cargo no se puede asignar: el ambito no coincide con la entidad que se
 *  paso, la entidad no existe o esta cerrada, o ya estaba asignado igual. */
export class CargoInvalido extends Error {
  constructor(motivo: string) {
    super(motivo)
    this.name = 'CargoInvalido'
  }
}

export class CambioDeAutoridadDenegado extends ErrorDeNegocio {
  constructor() {
    super('No podés administrar autoridades de ese ámbito.')
  }
}

export class DatosDePuestaEnMarchaInvalidos extends ErrorDeNegocio {
  constructor() {
    super('Indicá una persona existente o los datos de una persona nueva.')
  }
}

export class GrupoConJefatura extends ErrorDeNegocio {
  constructor() {
    super('El grupo ya tiene jefatura vigente; a partir de acá se autogestiona.')
  }
}

export class PersonaDeOtroGrupo extends ErrorDeNegocio {
  constructor() {
    super(
      'La persona ya pertenece a otro grupo. No la cargues de nuevo; corresponde pedir un pase entre grupos, que todavía no se puede iniciar desde esta pantalla.',
    )
  }
}

export class PersonaYaPerteneceAlGrupo extends ErrorDeNegocio {
  constructor() {
    super('La persona ya pertenece al grupo y no es dirigente de una unidad abierta.')
  }
}

export class PersonaInexistente extends ErrorDeNegocio {
  constructor() {
    super('La persona indicada no existe.')
  }
}

interface DatosDeAsignacionDeCargo {
  readonly personaId: string
  readonly cargo: TipoDeCargo
  readonly ambitoId: string | null
  readonly desde: string
  readonly hasta?: string | null
}

export interface CoincidenciaDeDocumento {
  readonly id: string
  readonly nombres: string
  readonly apellidos: string
  readonly grupo: { readonly id: string; readonly nombre: string } | null
}

/** Lo que este modulo hace, que es mas que lo que publica: ver Personas en
 *  /dominio/publico.ts. `extends` es lo que hace que la implementacion no pueda
 *  quedar corta sin que TypeScript se entere. */
export interface ServicioDePersonas extends Personas {
  crearPersona(
    alcance: Alcance,
    datos: DatosDePersona,
    ingreso: DatosDeIngreso,
  ): Promise<PersonaConVinculos>
  personaPorDocumento(
    alcance: Alcance,
    tipo: TipoDeDocumento,
    numero: string,
  ): Promise<CoincidenciaDeDocumento | null>
  /** Corrige los datos personales de alguien del grupo. No toca la
   *  pertenencia, los cargos ni los equipos: eso son otros hechos. */
  editarPersona(alcance: Alcance, personaId: string, datos: DatosDePersona): Promise<Persona>
  reincorporarPersona(
    alcance: Alcance,
    grupoId: string,
    personaId: string,
    categoria: Categoria,
    unidadId: string | null,
  ): Promise<Pertenencia>
  darDeBaja(alcance: Alcance, grupoId: string, personaId: string): Promise<Pertenencia>
  cambiarDeCategoria(
    alcance: Alcance,
    grupoId: string,
    personaId: string,
    categoria: Categoria,
    unidadId: string | null,
  ): Promise<{ anterior: Pertenencia; nueva: Pertenencia }>

  /** Pasa a un dirigente a otra unidad de su grupo desde una fecha: cierra la
   *  pertenencia vigente la vispera y abre una nueva. El historial es lo que
   *  hace que una consulta a una fecha pasada vea la unidad de ese dia. */
  cambiarDeUnidad(
    alcance: Alcance,
    personaId: string,
    unidadId: string,
    desde: string,
  ): Promise<Pertenencia>

  /** La ceremonia de pases: varios beneficiarios de un grupo cambian de unidad
   *  el mismo dia. Es el mismo tramo que `cambiarDeUnidad` -cerrar la vigente
   *  la vispera y abrir la nueva-, con dos diferencias: va en lote y todo en
   *  una transaccion, y la categoria puede cambiar, porque el rover que pasa a
   *  dirigente queda activo. */
  registrarPases(
    alcance: Alcance,
    grupoId: string,
    fecha: string,
    pases: readonly Pase[],
  ): Promise<readonly Pertenencia[]>

  /** Una persona del padrón de un grupo, sólo para su jefatura y Secretaría. */
  obtenerPersona(alcance: Alcance, personaId: string): Promise<PersonaConVinculos | null>
  /** Las personas con pertenencia vigente en ese grupo, ordenadas por apellido. */
  listarPersonas(alcance: Alcance, grupoId: string): Promise<readonly PersonaConVinculos[]>
  cerrarUnidad(alcance: Alcance, grupoId: string, unidadId: string): Promise<void>

  /** Quién conduce cada grupo hoy. Es el directorio de la asociación —el
   *  complemento del árbol de distritos— y por eso no se filtra por alcance:
   *  saber quién es el jefe del grupo 7 no dice nada de la gente del grupo 7.
   *  Sus datos, su cuenta y sus salidas siguen yendo por alcance.
   *
   *  Una consulta suelta y no un campo de `Grupo` porque la flecha va en esta
   *  dirección: `personas` conoce a `estructura`, no al revés. Mismo motivo
   *  que `afiliadosEn`. */
  jefesDeGrupos(
    alcance: Alcance,
    grupoIds: readonly string[],
    fecha: string,
  ): Promise<readonly JefeDeGrupo[]>

  /** Le da a una persona un cargo en la entidad que corresponde a su ambito:
   *  un grupo, un distrito, o ninguna si es de la diocesis. */
  ponerEnMarcha(alcance: Alcance, datos: DatosDePuestaEnMarcha): Promise<string>
  asignarCargo(datos: DatosDeAsignacionDeCargo): Promise<Cargo>
  asignarCargoComo(actor: Actor, datos: DatosDeAsignacionDeCargo): Promise<Cargo>
  revocarCargo(actor: Actor, cargoId: string): Promise<void>

  integrarEquipo(
    actor: Actor,
    datos: {
      personaId: string
      tipo: TipoDeEquipo
      ambitoTipo: 'grupo' | 'diocesis'
      ambitoId: string | null
      desde: string
      hasta?: string | null
    },
  ): Promise<IntegranteDeEquipo>
  revocarIntegranteDeEquipo(actor: Actor, integranteId: string): Promise<void>
}

/** La vispera de una fecha de calendario. En UTC a proposito: aaaa-mm-dd no
 *  tiene hora ni zona, y hacer la cuenta en local haria que un cambio de huso
 *  corriera el dia. No consulta el reloj: es aritmetica sobre el argumento.
 *
 *  Es de este modulo y no de core porque hoy la necesita una sola operacion; si
 *  aparece un segundo consumidor, se muda a @gps/core/fechas con los demas. */
function laVispera(fecha: string): string {
  const dia = new Date(`${fecha}T00:00:00Z`)
  dia.setUTCDate(dia.getUTCDate() - 1)
  return dia.toISOString().slice(0, 10)
}

function fichaPorDocumento(bd: Bd, tipo: TipoDeDocumento, numero: string, fecha: string) {
  return bd
    .select({
      id: personas.id,
      nombres: personas.nombres,
      apellidos: personas.apellidos,
      grupoId: pertenencias.grupoId,
    })
    .from(personas)
    .leftJoin(
      pertenencias,
      and(
        eq(pertenencias.personaId, personas.id),
        lte(pertenencias.desde, fecha),
        or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
      ),
    )
    .where(and(eq(personas.tipoDeDocumento, tipo), eq(personas.numeroDeDocumento, numero)))
    .get()
}

function pertenenciaAbierta(bd: Bd, personaId: string, grupoId?: string): Pertenencia | null {
  return (
    bd
      .select()
      .from(pertenencias)
      .where(
        and(
          eq(pertenencias.personaId, personaId),
          grupoId === undefined ? undefined : eq(pertenencias.grupoId, grupoId),
          isNull(pertenencias.hasta),
        ),
      )
      .get() ?? null
  )
}

function terminarPertenencias(
  tx: Bd,
  grupoId: string,
  fecha: string,
  ahora: Date,
  personaId?: string,
) {
  const hasta = laVispera(fecha)
  const terminadas = tx
    .update(pertenencias)
    .set({ hasta, actualizadoEn: ahora })
    .where(
      and(
        eq(pertenencias.grupoId, grupoId),
        personaId === undefined ? undefined : eq(pertenencias.personaId, personaId),
        lte(pertenencias.desde, fecha),
        or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
      ),
    )
    .returning()
    .all()

  // Si el vínculo aún no había empezado en la fecha de corte, se revoca sin alterar su período.
  const cargos = tx
    .update(tablaDeCargos)
    .set({
      hasta: sql`case when ${tablaDeCargos.desde} < ${fecha} then ${hasta} else ${tablaDeCargos.hasta} end`,
      revocadoEn: sql`case when ${tablaDeCargos.desde} >= ${fecha} then ${ahora.getTime()} else null end`,
      actualizadoEn: ahora,
    })
    .where(
      and(
        eq(tablaDeCargos.ambitoId, grupoId),
        personaId === undefined ? undefined : eq(tablaDeCargos.personaId, personaId),
        isNull(tablaDeCargos.revocadoEn),
        or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
      ),
    )
    .returning({ id: tablaDeCargos.id })
    .all().length

  const secretarias = tx
    .update(integrantesDeEquipo)
    .set({
      hasta: sql`case when ${integrantesDeEquipo.desde} < ${fecha} then ${hasta} else ${integrantesDeEquipo.hasta} end`,
      revocadoEn: sql`case when ${integrantesDeEquipo.desde} >= ${fecha} then ${ahora.getTime()} else null end`,
      actualizadoEn: ahora,
    })
    .where(
      and(
        inArray(
          integrantesDeEquipo.equipoId,
          tx
            .select({ id: equipos.id })
            .from(equipos)
            .where(
              and(
                eq(equipos.tipo, 'secretaria'),
                eq(equipos.ambitoTipo, 'grupo'),
                eq(equipos.ambitoId, grupoId),
              ),
            ),
        ),
        personaId === undefined ? undefined : eq(integrantesDeEquipo.personaId, personaId),
        isNull(integrantesDeEquipo.revocadoEn),
        or(isNull(integrantesDeEquipo.hasta), gte(integrantesDeEquipo.hasta, fecha)),
      ),
    )
    .returning({ id: integrantesDeEquipo.id })
    .all().length

  return { terminadas, cargos, secretarias }
}

/** El orden alfabetico lo hace Intl y no un ORDER BY: SQLite compara bytes, asi
 *  que "Ávila" caeria despues de "Zaballa". En un idioma con acentos eso no es
 *  estetica, es una lista en la que no se encuentra a la gente.
 *
 *  Ordenar en memoria es el mismo criterio que listarDistritos, que arma el
 *  arbol con tres consultas: con la cantidad de personas de una diocesis alcanza
 *  de sobra, y si algun dia deja de alcanzar se arregla en un solo lugar. */
const alfabeto = new Intl.Collator('es')

function rolDelCargo(cargo: TipoDeCargo, ambitoId: string | null): RolConAmbito | null {
  if (cargo === 'jefeDeGrupo' || cargo === 'director') {
    return {
      rol: cargo === 'director' ? 'directorDeGrupo' : cargo,
      ambito: { tipo: 'grupo', id: ambitoId },
    }
  }
  if (cargo === 'comisionadoDeDistrito') {
    return { rol: cargo, ambito: { tipo: 'distrito', id: ambitoId } }
  }
  if (cargo === 'jefeScoutDiocesano') {
    return { rol: cargo, ambito: { tipo: 'diocesis', id: null } }
  }
  return null
}

/** Los metodos devuelven Promise aunque el driver de SQLite sea sincrono: es la
 *  costura que deja pasar a Postgres o a un driver asincrono en el telefono sin
 *  tocar a ningun consumidor.
 *
 *  `estructura` entra por el constructor y no por el contexto: es una
 *  dependencia declarada del modulo, que la raiz de composicion le pasa ya
 *  construida (ver Module<S, D> en core). Asi el servicio la puede usar sin
 *  saber si hay un request encima, que es lo que le permite correr dentro del
 *  telefono. */
export function crearServicioDePersonas(core: Core, estructura: Estructura): ServicioDePersonas {
  const registrarLectura = crearRegistradorDeLecturas(core)
  const ventana = 60_000
  // shortcut: límite en memoria del proceso; compartirlo si hay varias instancias.
  const busquedasPorPersona = new Map<string, number[]>()
  let proximaLimpieza = 0

  function contarBusqueda(personaId: string, ahora: Date): void {
    const instante = ahora.getTime()
    const corte = instante - ventana
    if (instante >= proximaLimpieza) {
      for (const [id, busquedas] of busquedasPorPersona) {
        if ((busquedas.at(-1) ?? -Infinity) <= corte) busquedasPorPersona.delete(id)
      }
      proximaLimpieza = instante + ventana
    }
    const busquedas = busquedasPorPersona.get(personaId)?.filter((tiempo) => tiempo > corte) ?? []
    const primera = busquedas[0]
    if (busquedas.length >= 10 && primera !== undefined) {
      const segundos = Math.ceil((primera + ventana - instante) / 1000)
      throw new ErrorDeNegocio(
        `Alcanzaste el límite de búsquedas. Volvé a intentar en ${segundos} s.`,
        'LIMITE_DE_BUSQUEDAS',
        { segundos },
      )
    }
    busquedas.push(instante)
    busquedasPorPersona.set(personaId, busquedas)
  }

  core.eventos.suscribir('GrupoCerrado', async ({ grupoId, fecha }) => {
    const ahora = core.reloj.ahora()
    const personaIds = core.bd.transaction((tx) => {
      const { terminadas, cargos, secretarias } = terminarPertenencias(tx, grupoId, fecha, ahora)
      if (!(terminadas.length || cargos || secretarias)) return []
      core.auditoria.registrar(
        {
          actorPersonaId: null,
          origenInterno: 'GrupoCerrado',
          modulo: 'personas',
          accion: 'terminarVinculosDelGrupo',
          grupoId,
          entidadTipo: 'grupo',
          entidadId: grupoId,
          resumen: { pertenencias: terminadas.length, cargos, secretarias },
        },
        tx,
      )
      return [...new Set(terminadas.map(({ personaId }) => personaId))]
    })
    if (personaIds.length)
      await core.eventos.publicar('PertenenciasTerminadas', { personaIds, fecha })
  })

  core.eventos.suscribir('DistritoCerrado', ({ distritoId, fecha }) => {
    const ids = core.bd
      .select({ id: tablaDeCargos.id })
      .from(tablaDeCargos)
      .where(
        and(
          eq(tablaDeCargos.cargo, 'comisionadoDeDistrito'),
          eq(tablaDeCargos.ambitoId, distritoId),
          isNull(tablaDeCargos.revocadoEn),
          lte(tablaDeCargos.desde, fecha),
          or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
        ),
      )
      .all()
      .map(({ id }) => id)
    if (!ids.length) return

    const ahora = core.reloj.ahora()
    core.bd.transaction((tx) => {
      tx.update(tablaDeCargos)
        .set({ hasta: laVispera(fecha), actualizadoEn: ahora })
        .where(inArray(tablaDeCargos.id, ids))
        .run()
      core.auditoria.registrar(
        {
          actorPersonaId: null,
          origenInterno: 'DistritoCerrado',
          modulo: 'personas',
          accion: 'terminarCargoDeComisionado',
          entidadTipo: 'distrito',
          entidadId: distritoId,
          resumen: { cargos: ids.length, fecha },
        },
        tx,
      )
    })
  })

  async function validarAsignacionDeCargo(datos: DatosDeAsignacionDeCargo): Promise<void> {
    // Que la entidad exista y siga abierta lo verifica estructura, no una
    // foreign key: sus tablas son de otro modulo. Es la misma perdida
    // consciente que grupo_id en pertenencias.
    const ambito = ambitoDelCargo(datos.cargo)
    const nombre = nombreDelCargo(datos.cargo)
    if (ambito === 'diocesis') {
      if (datos.ambitoId !== null) {
        throw new CargoInvalido(`${nombre} es de la diocesis: no apunta a ninguna entidad.`)
      }
    } else if (datos.ambitoId === null) {
      throw new CargoInvalido(`${nombre} necesita el ${ambito} al que corresponde.`)
    } else if (ambito === 'grupo') {
      if (!(await estructura.obtenerGrupo(datos.ambitoId))) {
        throw new CargoInvalido(`${nombre}: el grupo no existe o esta cerrado.`)
      }
      const hoy = aFechaDeCalendario(core.reloj.ahora())
      const pertenencia = core.bd
        .select({ id: pertenencias.id })
        .from(pertenencias)
        .where(
          and(
            eq(pertenencias.personaId, datos.personaId),
            eq(pertenencias.grupoId, datos.ambitoId),
            lte(pertenencias.desde, hoy),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, hoy)),
          ),
        )
        .get()
      if (!pertenencia) throw new CargoInvalido(`${nombre}: la persona no pertenece al grupo.`)
    } else if (!(await estructura.distritoEstaAbierto(datos.ambitoId))) {
      throw new CargoInvalido(`${nombre}: el distrito no existe o esta cerrado.`)
    }

    // El UNIQUE de la tabla ataja el duplicado exacto salvo cuando ambito_id
    // es NULL: SQLite trata dos NULL como distintos. Por eso el de la
    // diocesis se verifica aca, que es el unico caso que la base deja pasar.
    if (ambito === 'diocesis') {
      const yaEsta = core.bd
        .select({ id: tablaDeCargos.id })
        .from(tablaDeCargos)
        .where(
          and(
            eq(tablaDeCargos.personaId, datos.personaId),
            eq(tablaDeCargos.cargo, datos.cargo),
            isNull(tablaDeCargos.ambitoId),
            eq(tablaDeCargos.desde, datos.desde),
          ),
        )
        .get()
      if (yaEsta) throw new CargoInvalido(`${nombre} ya esta cargado con esa fecha.`)
    }
  }

  function construirCargo(datos: DatosDeAsignacionDeCargo): Cargo {
    const ahora = core.reloj.ahora()
    return {
      id: core.nuevoId('cargo'),
      personaId: datos.personaId,
      ambitoId: datos.ambitoId,
      cargo: datos.cargo,
      desde: datos.desde,
      hasta: datos.hasta ?? null,
      revocadoEn: null,
      creadoEn: ahora,
      actualizadoEn: ahora,
    }
  }

  const servicio: ServicioDePersonas = {
    async personaExiste(personaId) {
      return (
        core.bd
          .select({ id: personas.id })
          .from(personas)
          .where(eq(personas.id, personaId))
          .get() !== undefined
      )
    },

    async nombreDe(personaId) {
      return (
        core.bd
          .select({ nombres: personas.nombres, apellidos: personas.apellidos })
          .from(personas)
          .where(eq(personas.id, personaId))
          .get() ?? null
      )
    },

    async grupoVigenteDe(personaId, fecha) {
      return (
        core.bd
          .select({ grupoId: pertenencias.grupoId })
          .from(pertenencias)
          .where(
            and(
              eq(pertenencias.personaId, personaId),
              lte(pertenencias.desde, fecha),
              or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
            ),
          )
          .get()?.grupoId ?? null
      )
    },

    async funcionesVigentes(personaId, fecha) {
      const resultado: RolConAmbito[] = []
      const pertenencia = core.bd
        .select({ grupoId: pertenencias.grupoId, categoria: pertenencias.categoria })
        .from(pertenencias)
        .where(
          and(
            eq(pertenencias.personaId, personaId),
            lte(pertenencias.desde, fecha),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
          ),
        )
        .get()
      if (pertenencia?.categoria === 'activo') {
        resultado.push({
          rol: 'dirigente',
          ambito: { tipo: 'grupo', id: pertenencia.grupoId },
        })
      }

      const filasDeCargos = core.bd
        .select({ cargo: tablaDeCargos.cargo, ambitoId: tablaDeCargos.ambitoId })
        .from(tablaDeCargos)
        .where(
          and(
            eq(tablaDeCargos.personaId, personaId),
            isNull(tablaDeCargos.revocadoEn),
            lte(tablaDeCargos.desde, fecha),
            or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
          ),
        )
        .all()
      for (const fila of filasDeCargos) {
        const funcion = rolDelCargo(fila.cargo, fila.ambitoId)
        if (funcion) resultado.push(funcion)
      }

      const filasDeEquipos = core.bd
        .select({ tipo: equipos.tipo, ambitoTipo: equipos.ambitoTipo, ambitoId: equipos.ambitoId })
        .from(integrantesDeEquipo)
        .innerJoin(equipos, eq(equipos.id, integrantesDeEquipo.equipoId))
        .where(
          and(
            eq(integrantesDeEquipo.personaId, personaId),
            isNull(integrantesDeEquipo.revocadoEn),
            lte(integrantesDeEquipo.desde, fecha),
            or(isNull(integrantesDeEquipo.hasta), gte(integrantesDeEquipo.hasta, fecha)),
          ),
        )
        .all()
      for (const fila of filasDeEquipos) {
        resultado.push({
          rol: fila.tipo === 'secretaria' ? 'secretariaDeGrupo' : fila.tipo,
          ambito: {
            tipo: fila.ambitoTipo,
            id: fila.ambitoId,
          },
        })
      }

      return resultado
    },

    async integrarEquipo(actor, datos) {
      const esSecretaria = datos.tipo === 'secretaria'
      const ambitoValido = esSecretaria
        ? datos.ambitoTipo === 'grupo' && datos.ambitoId !== null
        : datos.ambitoTipo === 'diocesis' && datos.ambitoId === null
      const autorizado = esSecretaria
        ? datos.ambitoId !== null && puedeAdministrarPlantelDeGrupo(actor, datos.ambitoId)
        : puedeAdministrarEquiposDiocesanos(actor)
      if (!ambitoValido || !autorizado) throw new CambioDeAutoridadDenegado()

      const persona = core.bd
        .select({ id: personas.id })
        .from(personas)
        .where(eq(personas.id, datos.personaId))
        .get()
      if (!persona) throw new CambioDeAutoridadDenegado()

      if (esSecretaria) {
        const hoy = aFechaDeCalendario(core.reloj.ahora())
        const pertenece = core.bd
          .select({ id: pertenencias.id })
          .from(pertenencias)
          .where(
            and(
              eq(pertenencias.personaId, datos.personaId),
              eq(pertenencias.grupoId, datos.ambitoId as string),
              lte(pertenencias.desde, hoy),
              or(isNull(pertenencias.hasta), gte(pertenencias.hasta, hoy)),
            ),
          )
          .get()
        if (!pertenece) throw new CambioDeAutoridadDenegado()
      }

      const ahora = core.reloj.ahora()
      const equipo = core.bd
        .select({ id: equipos.id })
        .from(equipos)
        .where(
          and(
            eq(equipos.tipo, datos.tipo),
            eq(equipos.ambitoTipo, datos.ambitoTipo),
            datos.ambitoId === null
              ? isNull(equipos.ambitoId)
              : eq(equipos.ambitoId, datos.ambitoId),
          ),
        )
        .get()
      const equipoId = equipo?.id ?? core.nuevoId('equipo')

      const integrante: IntegranteDeEquipo = {
        id: core.nuevoId('integrante_de_equipo'),
        equipoId,
        personaId: datos.personaId,
        desde: datos.desde,
        hasta: datos.hasta ?? null,
        revocadoEn: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }

      core.bd.transaction((tx) => {
        if (!equipo) {
          tx.insert(equipos)
            .values({
              id: equipoId,
              tipo: datos.tipo,
              ambitoTipo: datos.ambitoTipo,
              ambitoId: datos.ambitoId,
              creadoEn: ahora,
              actualizadoEn: ahora,
            })
            .run()
        }
        tx.insert(integrantesDeEquipo).values(integrante).run()
        core.auditoria.registrar(
          {
            actorPersonaId: actor.personaId,
            modulo: 'personas',
            accion: `equipo.${datos.tipo}.integrar`,
            elevado: actor.estaElevado,
            grupoId: datos.ambitoTipo === 'grupo' ? datos.ambitoId : null,
            entidadTipo: 'integranteDeEquipo',
            entidadId: integrante.id,
            objetivoPersonaId: datos.personaId,
            resumen: { personaId: datos.personaId },
          },
          tx,
        )
      })
      return integrante
    },

    async revocarIntegranteDeEquipo(actor, integranteId) {
      const fila = core.bd
        .select({
          personaId: integrantesDeEquipo.personaId,
          tipo: equipos.tipo,
          ambitoTipo: equipos.ambitoTipo,
          ambitoId: equipos.ambitoId,
        })
        .from(integrantesDeEquipo)
        .innerJoin(equipos, eq(equipos.id, integrantesDeEquipo.equipoId))
        .where(eq(integrantesDeEquipo.id, integranteId))
        .get()
      if (!fila) return
      const autorizado =
        fila.ambitoTipo === 'grupo' && fila.ambitoId !== null
          ? puedeAdministrarPlantelDeGrupo(actor, fila.ambitoId)
          : puedeAdministrarEquiposDiocesanos(actor)
      if (!autorizado) throw new CambioDeAutoridadDenegado()

      const ahora = core.reloj.ahora()
      core.bd.transaction((tx) => {
        tx.update(integrantesDeEquipo)
          .set({ revocadoEn: ahora, actualizadoEn: ahora })
          .where(eq(integrantesDeEquipo.id, integranteId))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: actor.personaId,
            modulo: 'personas',
            accion: `equipo.${fila.tipo}.revocar`,
            elevado: actor.estaElevado,
            grupoId: fila.ambitoTipo === 'grupo' ? fila.ambitoId : null,
            entidadTipo: 'integranteDeEquipo',
            entidadId: integranteId,
            objetivoPersonaId: fila.personaId,
            resumen: { personaId: fila.personaId },
          },
          tx,
        )
      })
    },

    async ponerEnMarcha(alcance, datos) {
      if (!puedeAdministrarEstructura(alcance.actor)) throw new CambioDeAutoridadDenegado()
      const grupo = await estructura.obtenerGrupo(datos.grupoId)
      if (!grupo) throw new GrupoInexistente(datos.grupoId)

      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      const jefatura = core.bd
        .select({ id: tablaDeCargos.id })
        .from(tablaDeCargos)
        .where(
          and(
            eq(tablaDeCargos.cargo, 'jefeDeGrupo'),
            eq(tablaDeCargos.ambitoId, datos.grupoId),
            isNull(tablaDeCargos.revocadoEn),
            lte(tablaDeCargos.desde, fecha),
            or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
          ),
        )
        .get()
      if (jefatura) throw new GrupoConJefatura()

      const personaNueva = datos.datosDePersona
      const personaIdExistente = datos.personaId
      if ((personaNueva === undefined) === (personaIdExistente === undefined)) {
        throw new DatosDePuestaEnMarchaInvalidos()
      }

      let persona: Persona
      let crearFicha = false
      if (personaNueva !== undefined) {
        const problemas = validarPersona(personaNueva, ahora)
        if (problemas.length) throw new DatosInvalidos(problemas)
        const numeroDeDocumento = normalizarNumero(personaNueva.numeroDeDocumento)
        const repetida = core.bd
          .select({ id: personas.id })
          .from(personas)
          .where(
            and(
              eq(personas.tipoDeDocumento, personaNueva.tipoDeDocumento),
              eq(personas.numeroDeDocumento, numeroDeDocumento),
            ),
          )
          .get()
        if (repetida) {
          const pertenenciaActual = core.bd
            .select({ grupoId: pertenencias.grupoId })
            .from(pertenencias)
            .where(
              and(
                eq(pertenencias.personaId, repetida.id),
                lte(pertenencias.desde, fecha),
                or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
              ),
            )
            .get()
          if (pertenenciaActual && pertenenciaActual.grupoId !== datos.grupoId) {
            throw new PersonaDeOtroGrupo()
          }
          throw new DocumentoDuplicado(personaNueva.tipoDeDocumento, numeroDeDocumento)
        }
        persona = {
          ...personaNueva,
          id: core.nuevoId('persona'),
          numeroDeDocumento,
          nombres: personaNueva.nombres.trim(),
          apellidos: personaNueva.apellidos.trim(),
          domicilio: personaNueva.domicilio.trim(),
          telefonoDeContacto: personaNueva.telefonoDeContacto.trim(),
          responsable: personaNueva.responsable?.trim() ?? '',
          creadoEn: ahora,
          actualizadoEn: ahora,
        }
        crearFicha = true
      } else if (personaIdExistente !== undefined) {
        const existente = core.bd
          .select()
          .from(personas)
          .where(eq(personas.id, personaIdExistente))
          .get()
        if (!existente) throw new PersonaInexistente()
        persona = existente
      } else {
        throw new DatosDePuestaEnMarchaInvalidos()
      }

      const pertenenciaExistente = core.bd
        .select({
          id: pertenencias.id,
          grupoId: pertenencias.grupoId,
          categoria: pertenencias.categoria,
          unidadId: pertenencias.unidadId,
        })
        .from(pertenencias)
        .where(
          and(
            eq(pertenencias.personaId, persona.id),
            lte(pertenencias.desde, fecha),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
          ),
        )
        .get()
      if (pertenenciaExistente?.grupoId !== undefined) {
        if (pertenenciaExistente.grupoId !== datos.grupoId) throw new PersonaDeOtroGrupo()
        if (pertenenciaExistente.categoria !== 'activo' || !pertenenciaExistente.unidadId) {
          throw new PersonaYaPerteneceAlGrupo()
        }
      }
      const reutilizarPertenencia = pertenenciaExistente !== undefined

      const nombreDeUnidad = datos.nombreDeUnidad.trim()
      const unidadExistente = grupo.unidades.find(
        (unidad) => unidad.rama === datos.rama && unidad.nombre === nombreDeUnidad,
      )
      if (unidadExistente && unidadExistente.sexo !== datos.sexo) {
        throw new DatosInvalidos([
          { campo: 'unidad', mensaje: 'La unidad existente tiene otro sexo.' },
        ])
      }
      const unidad =
        unidadExistente ??
        (await estructura.abrirUnidadParaPuestaEnMarcha(alcance, {
          grupoId: datos.grupoId,
          rama: datos.rama,
          sexo: datos.sexo,
          nombre: datos.nombreDeUnidad,
        }))
      const ingreso: DatosDeIngreso = {
        grupoId: datos.grupoId,
        categoria: 'activo',
        unidadId: unidad.id,
        desde: fecha,
        cargos: [{ cargo: 'jefeDeGrupo', hasta: null }],
      }
      const problemasDeIngreso = validarIngreso(ingreso, [...grupo.unidades, unidad], ahora)
      if (problemasDeIngreso.length) throw new DatosInvalidos(problemasDeIngreso)

      const pertenencia: Pertenencia = {
        id: core.nuevoId('pertenencia'),
        personaId: persona.id,
        grupoId: datos.grupoId,
        categoria: 'activo',
        unidadId: unidad.id,
        desde: fecha,
        hasta: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }
      const cargo: Cargo = {
        id: core.nuevoId('cargo'),
        personaId: persona.id,
        ambitoId: datos.grupoId,
        cargo: 'jefeDeGrupo',
        desde: fecha,
        hasta: null,
        revocadoEn: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }

      core.bd.transaction((tx) => {
        const jefaturaActual = tx
          .select({ id: tablaDeCargos.id })
          .from(tablaDeCargos)
          .where(
            and(
              eq(tablaDeCargos.cargo, 'jefeDeGrupo'),
              eq(tablaDeCargos.ambitoId, datos.grupoId),
              isNull(tablaDeCargos.revocadoEn),
              lte(tablaDeCargos.desde, fecha),
              or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
            ),
          )
          .get()
        if (jefaturaActual) throw new GrupoConJefatura()

        const pertenenciaActual = tx
          .select({
            id: pertenencias.id,
            grupoId: pertenencias.grupoId,
            categoria: pertenencias.categoria,
            unidadId: pertenencias.unidadId,
          })
          .from(pertenencias)
          .where(
            and(
              eq(pertenencias.personaId, persona.id),
              lte(pertenencias.desde, fecha),
              or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
            ),
          )
          .get()
        if (reutilizarPertenencia) {
          if (
            pertenenciaActual?.id !== pertenenciaExistente?.id ||
            pertenenciaActual.grupoId !== datos.grupoId ||
            pertenenciaActual.categoria !== 'activo' ||
            !pertenenciaActual.unidadId
          ) {
            throw new PersonaYaPerteneceAlGrupo()
          }
        } else if (pertenenciaActual) {
          if (pertenenciaActual.grupoId !== datos.grupoId) throw new PersonaDeOtroGrupo()
          throw new PersonaYaPerteneceAlGrupo()
        }

        if (crearFicha) {
          const repetida = tx
            .select({ id: personas.id })
            .from(personas)
            .where(
              and(
                eq(personas.tipoDeDocumento, persona.tipoDeDocumento),
                eq(personas.numeroDeDocumento, persona.numeroDeDocumento),
              ),
            )
            .get()
          if (repetida) {
            throw new DocumentoDuplicado(persona.tipoDeDocumento, persona.numeroDeDocumento)
          }
          tx.insert(personas).values(persona).run()
        } else if (
          !tx.select({ id: personas.id }).from(personas).where(eq(personas.id, persona.id)).get()
        ) {
          throw new PersonaInexistente()
        }
        if (!reutilizarPertenencia) tx.insert(pertenencias).values(pertenencia).run()
        tx.insert(tablaDeCargos).values(cargo).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'ponerEnMarcha',
            elevado: alcance.actor.estaElevado,
            grupoId: datos.grupoId,
            entidadTipo: 'persona',
            entidadId: persona.id,
            objetivoPersonaId: persona.id,
            resumen: { unidadId: unidad.id, personaCreada: crearFicha },
          },
          tx,
        )
      })
      return persona.id
    },

    async personaPorDocumento(alcance, tipo, numero) {
      if (!puedeBuscarPorDocumento(alcance.actor)) throw new CambioDeAutoridadDenegado()
      const ahora = core.reloj.ahora()
      contarBusqueda(alcance.actor.personaId, ahora)
      const problema = validarDocumento(tipo, numero)
      if (problema) throw new DatosInvalidos([problema])
      const ficha = fichaPorDocumento(
        core.bd,
        tipo,
        normalizarNumero(numero),
        aFechaDeCalendario(ahora),
      )
      const grupo = ficha?.grupoId ? await estructura.obtenerGrupo(ficha.grupoId) : null
      registrarLectura({
        actorPersonaId: alcance.actor.personaId,
        modulo: 'personas',
        accion: 'persona.buscarPorDocumento',
        elevado: alcance.actor.estaElevado,
        entidadTipo: 'documento',
        resumen: { cantidad: ficha ? 1 : 0 },
      })
      if (!ficha) return null
      const { id, nombres, apellidos } = ficha
      return {
        id,
        nombres,
        apellidos,
        grupo: grupo ? { id: grupo.id, nombre: grupo.nombre } : null,
      }
    },

    async crearPersona(alcance, datos, ingreso) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, ingreso.grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      // Primero el grupo: sin el no se pueden validar ni la unidad ni la
      // existencia del destino, y no tiene sentido validar lo demas.
      const grupo = await estructura.obtenerGrupo(ingreso.grupoId)
      if (!grupo) throw new GrupoInexistente(ingreso.grupoId)

      const hoy = core.reloj.ahora()
      const problemas: readonly Problema[] = [
        ...validarPersona(datos, hoy),
        ...validarIngreso(ingreso, grupo.unidades, hoy),
      ]
      if (problemas.length > 0) throw new DatosInvalidos(problemas)

      const numeroDeDocumento = normalizarNumero(datos.numeroDeDocumento)

      const ahora = hoy
      const persona = {
        ...datos,
        id: core.nuevoId('persona'),
        numeroDeDocumento,
        nombres: datos.nombres.trim(),
        apellidos: datos.apellidos.trim(),
        domicilio: datos.domicilio.trim(),
        telefonoDeContacto: datos.telefonoDeContacto.trim(),
        responsable: datos.responsable?.trim() ?? '',
        creadoEn: ahora,
        actualizadoEn: ahora,
      }
      const pertenencia: Pertenencia = {
        id: core.nuevoId('pertenencia'),
        personaId: persona.id,
        grupoId: ingreso.grupoId,
        categoria: ingreso.categoria,
        unidadId: ingreso.unidadId,
        desde: ingreso.desde,
        hasta: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }
      const cargosDeLaPersona: Cargo[] = ingreso.cargos.map((datosDelCargo) => ({
        id: core.nuevoId('cargo'),
        personaId: persona.id,
        ambitoId: ingreso.grupoId,
        cargo: datosDelCargo.cargo,
        // El desde del cargo es el de la pertenencia: sin edicion todavia, y
        // pedir la misma fecha una vez por cargo no le sirve a nadie.
        desde: ingreso.desde,
        hasta: datosDelCargo.hasta,
        revocadoEn: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }))

      const duplicado = core.bd.transaction((tx) => {
        const existente = fichaPorDocumento(
          tx,
          datos.tipoDeDocumento,
          numeroDeDocumento,
          aFechaDeCalendario(ahora),
        )
        if (existente) return new AltaDuplicada(existente.grupoId, ingreso.grupoId)
        tx.insert(personas).values(persona).run()
        tx.insert(pertenencias).values(pertenencia).run()
        if (cargosDeLaPersona.length > 0) {
          tx.insert(tablaDeCargos).values(cargosDeLaPersona).run()
        }
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'crearPersona',
            elevado: alcance.actor.estaElevado,
            grupoId: ingreso.grupoId,
            entidadTipo: 'persona',
            entidadId: persona.id,
            objetivoPersonaId: persona.id,
            resumen: {
              categoria: ingreso.categoria,
              cargos: ingreso.cargos.map((cargo) => cargo.cargo),
            },
          },
          tx,
        )
      })

      if (duplicado) {
        contarBusqueda(alcance.actor.personaId, ahora)
        registrarLectura({
          actorPersonaId: alcance.actor.personaId,
          modulo: 'personas',
          accion: 'persona.buscarDocumentoEnAlta',
          elevado: alcance.actor.estaElevado,
          grupoId: ingreso.grupoId,
          entidadTipo: 'documento',
          resumen: { cantidad: 1 },
        })
        throw duplicado
      }
      // Recién creada: todavía no integra ningún equipo.
      return { ...persona, pertenencia, cargos: cargosDeLaPersona, equipos: [] }
    },

    async cerrarUnidad(alcance, grupoId, unidadId) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      const fecha = aFechaDeCalendario(core.reloj.ahora())
      const personaVigente = core.bd
        .select({ id: pertenencias.id })
        .from(pertenencias)
        .where(
          and(
            eq(pertenencias.grupoId, grupoId),
            eq(pertenencias.unidadId, unidadId),
            lte(pertenencias.desde, fecha),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
          ),
        )
        .get()
      if (personaVigente) throw new UnidadConPersonas()
      await estructura.cerrarUnidad(alcance, grupoId, unidadId)
    },

    async editarPersona(alcance, personaId, datos) {
      const hoy = core.reloj.ahora()
      // El grupo de la persona es el que decide quien puede corregirla. Sin
      // pertenencia vigente no hay grupo, y sin grupo no hay nadie autorizado:
      // el mismo camino que una persona que no existe, y a proposito, porque
      // distinguirlos contaria si existe.
      const vigente = core.bd
        .select({ grupoId: pertenencias.grupoId })
        .from(pertenencias)
        .where(and(eq(pertenencias.personaId, personaId), isNull(pertenencias.hasta)))
        .get()
      if (!vigente || !puedeAdministrarPlantelDeGrupo(alcance.actor, vigente.grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }

      const problemas = validarPersona(datos, hoy)
      if (problemas.length > 0) throw new DatosInvalidos(problemas)

      const numeroDeDocumento = normalizarNumero(datos.numeroDeDocumento)
      // El duplicado se busca contra las demas: guardar sin tocar el documento
      // no puede chocar consigo misma. Igual que en el alta, este SELECT es
      // para el mensaje; la garantia es el UNIQUE de la tabla.
      const otra = core.bd
        .select({ id: personas.id })
        .from(personas)
        .where(
          and(
            eq(personas.tipoDeDocumento, datos.tipoDeDocumento),
            eq(personas.numeroDeDocumento, numeroDeDocumento),
            ne(personas.id, personaId),
          ),
        )
        .get()
      if (otra) throw new DocumentoDuplicado(datos.tipoDeDocumento, numeroDeDocumento)

      const corregida = {
        ...datos,
        numeroDeDocumento,
        nombres: datos.nombres.trim(),
        apellidos: datos.apellidos.trim(),
        domicilio: datos.domicilio.trim(),
        telefonoDeContacto: datos.telefonoDeContacto.trim(),
        responsable: datos.responsable?.trim(),
        actualizadoEn: hoy,
      }
      // La auditoria guarda sólo lo que cambió, con su valor anterior: es lo
      // que hace falta para entender dos correcciones que se pisan.
      const anterior = core.bd.select().from(personas).where(eq(personas.id, personaId)).get()
      const campos = Object.keys(datos) as (keyof DatosDePersona)[]
      const cambios = anterior
        ? campos.flatMap((campo) => {
            const nuevo = corregida[campo]
            return nuevo === undefined || anterior[campo] === nuevo
              ? []
              : [{ campo, anterior: anterior[campo], nuevo }]
          })
        : []
      return core.bd.transaction((tx) => {
        const fila = tx
          .update(personas)
          .set(corregida)
          .where(eq(personas.id, personaId))
          .returning()
          .get()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'editarPersona',
            elevado: alcance.actor.estaElevado,
            grupoId: vigente.grupoId,
            entidadTipo: 'persona',
            entidadId: personaId,
            objetivoPersonaId: personaId,
            cambios,
          },
          tx,
        )
        return fila
      })
    },

    async reincorporarPersona(alcance, grupoId, personaId, categoria, unidadId) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      const grupo = await estructura.obtenerGrupo(grupoId)
      if (!grupo) throw new GrupoInexistente(grupoId)
      const ahora = core.reloj.ahora()
      const desde = aFechaDeCalendario(ahora)
      const problemas = validarIngreso(
        { grupoId, categoria, unidadId, desde, cargos: [] },
        grupo.unidades,
        ahora,
      )
      if (problemas.length) throw new DatosInvalidos(problemas)

      return core.bd.transaction((tx) => {
        const ficha = tx
          .select({ id: personas.id })
          .from(personas)
          .where(eq(personas.id, personaId))
          .get()
        if (!ficha || pertenenciaAbierta(tx, personaId)) {
          throw new ErrorDeNegocio(
            'No se puede reincorporar a la persona indicada.',
            'REINCORPORACION_NO_DISPONIBLE',
          )
        }
        const nueva: Pertenencia = {
          id: core.nuevoId('pertenencia'),
          personaId,
          grupoId,
          categoria,
          unidadId,
          desde,
          hasta: null,
          creadoEn: ahora,
          actualizadoEn: ahora,
        }
        tx.insert(pertenencias).values(nueva).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'reincorporarPersona',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'pertenencia',
            entidadId: nueva.id,
            objetivoPersonaId: personaId,
            resumen: { desde, categoria, unidadId },
          },
          tx,
        )
        return nueva
      })
    },

    async darDeBaja(alcance, grupoId, personaId) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      const terminada = core.bd.transaction((tx) => {
        const vigente = pertenenciaAbierta(tx, personaId, grupoId)
        const problemas = validarBaja(vigente, grupoId, ahora)
        if (!vigente || problemas.length) throw new DatosInvalidos(problemas)
        const { terminadas, cargos, secretarias } = terminarPertenencias(
          tx,
          grupoId,
          fecha,
          ahora,
          personaId,
        )
        const fin = terminadas.find(({ id }) => id === vigente.id)
        if (!fin)
          throw new DatosInvalidos([
            { campo: 'pertenencia', mensaje: 'La pertenencia ya terminó.' },
          ])
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'darDeBaja',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'pertenencia',
            entidadId: vigente.id,
            objetivoPersonaId: personaId,
            resumen: {
              fecha,
              anulada: estaAnulada(fin),
              cargos,
              secretarias,
            },
          },
          tx,
        )
        return fin
      })
      await core.eventos.publicar('PertenenciasTerminadas', { personaIds: [personaId], fecha })
      return terminada
    },

    async cambiarDeCategoria(alcance, grupoId, personaId, categoria, unidadId) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      const grupo = await estructura.obtenerGrupo(grupoId)
      if (!grupo) throw new GrupoInexistente(grupoId)
      const ahora = core.reloj.ahora()
      const fecha = aFechaDeCalendario(ahora)
      const destino = { categoria, unidadId }
      return core.bd.transaction((tx) => {
        const anterior = pertenenciaAbierta(tx, personaId, grupoId)
        const problemas = validarCambioDeCategoria(
          anterior,
          grupoId,
          destino,
          grupo.unidades,
          ahora,
        )
        if (!anterior || problemas.length) throw new DatosInvalidos(problemas)
        const hasta = laVispera(fecha)
        tx.update(pertenencias)
          .set({ hasta, actualizadoEn: ahora })
          .where(eq(pertenencias.id, anterior.id))
          .run()
        const nueva: Pertenencia = {
          ...destino,
          id: core.nuevoId('pertenencia'),
          personaId,
          grupoId,
          desde: fecha,
          hasta: null,
          creadoEn: ahora,
          actualizadoEn: ahora,
        }
        tx.insert(pertenencias).values(nueva).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'cambiarDeCategoria',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'pertenencia',
            entidadId: nueva.id,
            objetivoPersonaId: personaId,
            resumen: {
              fecha,
              anteriorId: anterior.id,
              anulada: estaAnulada({ ...anterior, hasta }),
            },
            cambios: [
              { campo: 'categoria', anterior: anterior.categoria, nuevo: categoria },
              { campo: 'unidadId', anterior: anterior.unidadId, nuevo: unidadId },
            ],
          },
          tx,
        )
        return { anterior: { ...anterior, hasta, actualizadoEn: ahora }, nueva }
      })
    },

    async cambiarDeUnidad(alcance, personaId, unidadId, desde) {
      const vigente = core.bd
        .select()
        .from(pertenencias)
        .where(and(eq(pertenencias.personaId, personaId), isNull(pertenencias.hasta)))
        .get()
      if (!vigente || !puedeAdministrarPlantelDeGrupo(alcance.actor, vigente.grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }

      const grupo = await estructura.obtenerGrupo(vigente.grupoId)
      if (!grupo) throw new GrupoInexistente(vigente.grupoId)

      const hoy = core.reloj.ahora()
      const problemas = validarCambioDeUnidad(vigente, unidadId, desde, grupo.unidades, hoy)
      if (problemas.length > 0) throw new DatosInvalidos(problemas)

      const nueva: Pertenencia = {
        id: core.nuevoId('pertenencia'),
        personaId,
        grupoId: vigente.grupoId,
        categoria: vigente.categoria,
        unidadId,
        desde,
        hasta: null,
        creadoEn: hoy,
        actualizadoEn: hoy,
      }
      // El orden importa: el indice parcial no admite dos pertenencias con
      // `hasta IS NULL`, asi que primero se cierra la vieja. La vispera y no el
      // mismo dia, para que `estaVigente` -que incluye las dos puntas- no vea
      // dos ese dia.
      core.bd.transaction((tx) => {
        tx.update(pertenencias)
          .set({ hasta: laVispera(desde), actualizadoEn: hoy })
          .where(eq(pertenencias.id, vigente.id))
          .run()
        tx.insert(pertenencias).values(nueva).run()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'personas',
            accion: 'cambiarDeUnidad',
            elevado: alcance.actor.estaElevado,
            grupoId: vigente.grupoId,
            entidadTipo: 'pertenencia',
            entidadId: nueva.id,
            objetivoPersonaId: personaId,
            resumen: { desde },
            cambios: [{ campo: 'unidadId', anterior: vigente.unidadId, nuevo: unidadId }],
          },
          tx,
        )
      })
      return nueva
    },

    async registrarPases(alcance, grupoId, fecha, pases) {
      if (!puedeAdministrarPlantelDeGrupo(alcance.actor, grupoId)) {
        throw new CambioDeAutoridadDenegado()
      }
      if (pases.length === 0) return []

      const grupo = await estructura.obtenerGrupo(grupoId)
      if (!grupo) throw new GrupoInexistente(grupoId)

      const hoy = core.reloj.ahora()
      const vigentes = new Map(
        core.bd
          .select()
          .from(pertenencias)
          .where(and(eq(pertenencias.grupoId, grupoId), isNull(pertenencias.hasta)))
          .all()
          .map((fila) => [fila.personaId, fila]),
      )

      // Se valida todo el lote antes de escribir nada: la ceremonia pasa
      // entera o no pasa. Una validacion por persona dentro de la transaccion
      // dejaria la mitad hecha si la tercera falla.
      const nuevas: Pertenencia[] = []
      const problemas: Problema[] = []
      for (const pase of pases) {
        const vigente = vigentes.get(pase.personaId)
        if (!vigente) {
          problemas.push({
            campo: 'unidad',
            mensaje: 'Alguien de la lista ya no pertenece al grupo: volvé a cargar la pantalla.',
          })
          continue
        }
        problemas.push(...validarPase(pase, vigente, fecha, grupo.unidades, hoy))
        nuevas.push({
          id: core.nuevoId('pertenencia'),
          personaId: pase.personaId,
          grupoId,
          categoria: pase.categoria,
          unidadId: pase.unidadDestinoId,
          desde: fecha,
          hasta: null,
          creadoEn: hoy,
          actualizadoEn: hoy,
        })
      }
      if (problemas.length > 0) throw new DatosInvalidos(problemas)

      // Mismo orden que en cambiarDeUnidad, y por la misma razon: el indice
      // parcial no admite dos pertenencias abiertas de la misma persona.
      core.bd.transaction((tx) => {
        for (const nueva of nuevas) {
          const vigente = vigentes.get(nueva.personaId)
          if (!vigente) continue
          tx.update(pertenencias)
            .set({ hasta: laVispera(fecha), actualizadoEn: hoy })
            .where(eq(pertenencias.id, vigente.id))
            .run()
          tx.insert(pertenencias).values(nueva).run()
          core.auditoria.registrar(
            {
              actorPersonaId: alcance.actor.personaId,
              modulo: 'personas',
              accion: 'registrarPases',
              elevado: alcance.actor.estaElevado,
              grupoId,
              entidadTipo: 'pertenencia',
              entidadId: nueva.id,
              objetivoPersonaId: nueva.personaId,
              resumen: { fecha },
              cambios: [
                { campo: 'unidadId', anterior: vigente.unidadId, nuevo: nueva.unidadId },
                ...(vigente.categoria === nueva.categoria
                  ? []
                  : [{ campo: 'categoria', anterior: vigente.categoria, nuevo: nueva.categoria }]),
              ],
            },
            tx,
          )
        }
      })
      return nuevas
    },

    async miembrosDelGrupo(grupoId, fecha) {
      // Vigente ese dia, con las dos puntas inclusivas: la misma regla que
      // estaVigente. No sirve filtrar por `hasta IS NULL`, que es "hoy".
      return core.bd
        .select()
        .from(pertenencias)
        .innerJoin(personas, eq(personas.id, pertenencias.personaId))
        .where(
          and(
            eq(pertenencias.grupoId, grupoId),
            lte(pertenencias.desde, fecha),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
          ),
        )
        .all()
        .map((fila) => ({
          persona: fila.personas,
          unidadId: fila.pertenencias.unidadId,
          categoria: fila.pertenencias.categoria,
        }))
    },

    async cargosDelGrupoEn(grupoId, fecha) {
      return core.bd
        .select({ personaId: tablaDeCargos.personaId, cargo: tablaDeCargos.cargo })
        .from(tablaDeCargos)
        .where(
          and(
            eq(tablaDeCargos.ambitoId, grupoId),
            lte(tablaDeCargos.desde, fecha),
            or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
            isNull(tablaDeCargos.revocadoEn),
          ),
        )
        .orderBy(tablaDeCargos.desde)
        .all()
    },

    async ocupantesDelCargo(cargo, ambitoId, fecha) {
      // Las dos puntas inclusivas, igual que estaVigente: un mandato que
      // termina el 30 de mayo todavia vale el 30 de mayo. El hasta puede estar
      // en el futuro -es un mandato-, por eso no alcanza con `hasta IS NULL`.
      return core.bd
        .select()
        .from(personas)
        .innerJoin(tablaDeCargos, eq(tablaDeCargos.personaId, personas.id))
        .where(
          and(
            eq(tablaDeCargos.cargo, cargo),
            ambitoId === null
              ? isNull(tablaDeCargos.ambitoId)
              : eq(tablaDeCargos.ambitoId, ambitoId),
            lte(tablaDeCargos.desde, fecha),
            or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
            isNull(tablaDeCargos.revocadoEn),
          ),
        )
        .orderBy(tablaDeCargos.desde)
        .all()
        .map((fila) => fila.personas)
    },

    async asignarCargo(datos) {
      await validarAsignacionDeCargo(datos)
      const cargo = construirCargo(datos)
      core.bd.insert(tablaDeCargos).values(cargo).run()
      return cargo
    },

    async asignarCargoComo(actor, datos) {
      const ambito = ambitoDelCargo(datos.cargo)
      const autorizado =
        ambito === 'grupo' && datos.ambitoId !== null
          ? puedeAdministrarPlantelDeGrupo(actor, datos.ambitoId)
          : puedeAdministrarEquiposDiocesanos(actor)
      if (!autorizado) throw new CambioDeAutoridadDenegado()

      // La validacion es async -consulta estructura-, asi que corre antes de
      // la transaccion: adentro de una transaccion de better-sqlite3 solo hay
      // lugar para trabajo sincrono.
      await validarAsignacionDeCargo(datos)
      const cargo = construirCargo(datos)
      core.bd.transaction((tx) => {
        tx.insert(tablaDeCargos).values(cargo).run()
        core.auditoria.registrar(
          {
            actorPersonaId: actor.personaId,
            modulo: 'personas',
            accion: `cargo.${datos.cargo}.asignar`,
            elevado: actor.estaElevado,
            grupoId: ambito === 'grupo' ? datos.ambitoId : null,
            entidadTipo: 'cargo',
            entidadId: cargo.id,
            objetivoPersonaId: datos.personaId,
            resumen: { cargo: datos.cargo, ambito },
          },
          tx,
        )
      })
      return cargo
    },

    async revocarCargo(actor, cargoId) {
      const fila = core.bd
        .select({
          personaId: tablaDeCargos.personaId,
          ambitoId: tablaDeCargos.ambitoId,
          cargo: tablaDeCargos.cargo,
        })
        .from(tablaDeCargos)
        .where(eq(tablaDeCargos.id, cargoId))
        .get()
      if (!fila) return
      const ambito = ambitoDelCargo(fila.cargo)
      const autorizado =
        ambito === 'grupo' && fila.ambitoId !== null
          ? puedeAdministrarPlantelDeGrupo(actor, fila.ambitoId)
          : puedeAdministrarEquiposDiocesanos(actor)
      if (!autorizado) throw new CambioDeAutoridadDenegado()

      const ahora = core.reloj.ahora()
      core.bd.transaction((tx) => {
        tx.update(tablaDeCargos)
          .set({ revocadoEn: ahora, actualizadoEn: ahora })
          .where(eq(tablaDeCargos.id, cargoId))
          .run()
        core.auditoria.registrar(
          {
            actorPersonaId: actor.personaId,
            modulo: 'personas',
            accion: `cargo.${fila.cargo}.revocar`,
            elevado: actor.estaElevado,
            grupoId: ambito === 'grupo' ? fila.ambitoId : null,
            entidadTipo: 'cargo',
            entidadId: cargoId,
            objetivoPersonaId: fila.personaId,
            resumen: { cargo: fila.cargo, ambito },
          },
          tx,
        )
      })
    },

    async jefesDeGrupos(_alcance, grupoIds, fecha) {
      if (grupoIds.length === 0) return []
      return core.bd
        .select({
          grupoId: tablaDeCargos.ambitoId,
          personaId: personas.id,
          nombres: personas.nombres,
          apellidos: personas.apellidos,
        })
        .from(tablaDeCargos)
        .innerJoin(personas, eq(personas.id, tablaDeCargos.personaId))
        .where(
          and(
            eq(tablaDeCargos.cargo, 'jefeDeGrupo'),
            inArray(tablaDeCargos.ambitoId, [...grupoIds]),
            isNull(tablaDeCargos.revocadoEn),
            lte(tablaDeCargos.desde, fecha),
            or(isNull(tablaDeCargos.hasta), gte(tablaDeCargos.hasta, fecha)),
          ),
        )
        .all()
        .flatMap((fila) => (fila.grupoId === null ? [] : [{ ...fila, grupoId: fila.grupoId }]))
    },

    async obtenerPersona(alcance, personaId) {
      const grupoId = core.bd
        .select({ grupoId: pertenencias.grupoId })
        .from(pertenencias)
        .where(and(eq(pertenencias.personaId, personaId), isNull(pertenencias.hasta)))
        .get()?.grupoId
      if (!grupoId || !puedeVerPersonasDelGrupo(alcance, grupoId)) return null

      registrarLectura({
        actorPersonaId: alcance.actor.personaId,
        modulo: 'personas',
        accion: 'persona.consultar',
        grupoId,
        entidadTipo: 'persona',
        entidadId: personaId,
        objetivoPersonaId: personaId,
      })

      const fila = core.bd
        .select()
        .from(pertenencias)
        .innerJoin(personas, eq(personas.id, pertenencias.personaId))
        .where(and(eq(pertenencias.personaId, personaId), isNull(pertenencias.hasta)))
        .get()
      if (!fila) return null
      const cargos = core.bd
        .select()
        .from(tablaDeCargos)
        .where(and(eq(tablaDeCargos.ambitoId, grupoId), isNull(tablaDeCargos.revocadoEn)))
        .all()
        .filter((cargo) => cargo.personaId === personaId)
      const equiposDePersona = core.bd
        .select({ integrante: integrantesDeEquipo, tipo: equipos.tipo })
        .from(integrantesDeEquipo)
        .innerJoin(equipos, eq(equipos.id, integrantesDeEquipo.equipoId))
        .where(
          and(
            eq(integrantesDeEquipo.personaId, personaId),
            isNull(integrantesDeEquipo.revocadoEn),
            or(
              eq(equipos.ambitoTipo, 'diocesis'),
              and(eq(equipos.ambitoTipo, 'grupo'), eq(equipos.ambitoId, grupoId)),
            ),
          ),
        )
        .all()
        .map(({ integrante, tipo }) => ({ ...integrante, tipo }))
      return {
        ...fila.personas,
        pertenencia: fila.pertenencias,
        cargos,
        equipos: equiposDePersona,
      }
    },

    async listarPersonas(alcance, grupoId) {
      if (!puedeVerPersonasDelGrupo(alcance, grupoId)) return []
      registrarLectura({
        actorPersonaId: alcance.actor.personaId,
        modulo: 'personas',
        accion: 'personas.listar',
        grupoId,
        entidadTipo: 'grupo',
        entidadId: grupoId,
      })
      // Dos consultas y el armado en memoria, el mismo criterio que
      // listarDistritos: con la cantidad de personas de un grupo alcanza de
      // sobra, y si algun dia deja de alcanzar se arregla en un solo lugar.
      const filas = core.bd
        .select()
        .from(pertenencias)
        .innerJoin(personas, eq(personas.id, pertenencias.personaId))
        .where(and(eq(pertenencias.grupoId, grupoId), isNull(pertenencias.hasta)))
        .all()

      // Los vencidos si, los revocados no: un cargo vencido es historia -la
      // pantalla decide si lo muestra con estaVigente- pero uno revocado dejo
      // de existir en el acto, y ninguna pantalla puede distinguirlo porque
      // `revocadoEn` no viaja. Es el mismo filtro que ya tenian los equipos.
      const filasDeCargos = core.bd
        .select()
        .from(tablaDeCargos)
        .where(and(eq(tablaDeCargos.ambitoId, grupoId), isNull(tablaDeCargos.revocadoEn)))
        .all()

      // Los equipos de ese grupo -hoy sólo Secretaría- más los diocesanos de
      // su gente: los dos son plantel para quien mira la pantalla. El filtro de
      // ámbito va en el WHERE: sin él entraban las Secretarías de los otros
      // catorce grupos, y la pantalla las dibujaba como si fueran de éste.
      const filasDeEquipos = core.bd
        .select({ integrante: integrantesDeEquipo, tipo: equipos.tipo })
        .from(integrantesDeEquipo)
        .innerJoin(equipos, eq(equipos.id, integrantesDeEquipo.equipoId))
        .where(
          and(
            isNull(integrantesDeEquipo.revocadoEn),
            or(
              eq(equipos.ambitoTipo, 'diocesis'),
              and(eq(equipos.ambitoTipo, 'grupo'), eq(equipos.ambitoId, grupoId)),
            ),
          ),
        )
        .all()

      const cargosPorPersona = new Map<string, Cargo[]>()
      for (const cargo of filasDeCargos) {
        const suyos = cargosPorPersona.get(cargo.personaId) ?? []
        suyos.push(cargo)
        cargosPorPersona.set(cargo.personaId, suyos)
      }

      const equiposPorPersona = new Map<string, (IntegranteDeEquipo & { tipo: TipoDeEquipo })[]>()
      for (const { integrante, tipo } of filasDeEquipos) {
        const suyos = equiposPorPersona.get(integrante.personaId) ?? []
        suyos.push({ ...integrante, tipo })
        equiposPorPersona.set(integrante.personaId, suyos)
      }

      return filas
        .map((fila) => ({
          ...fila.personas,
          pertenencia: fila.pertenencias,
          cargos: cargosPorPersona.get(fila.personas.id) ?? [],
          equipos: equiposPorPersona.get(fila.personas.id) ?? [],
        }))
        .sort(
          (una, otra) =>
            alfabeto.compare(una.apellidos, otra.apellidos) ||
            alfabeto.compare(una.nombres, otra.nombres),
        )
    },

    async miembrosActivos(fecha) {
      // Las dos puntas inclusivas: la misma regla que estaVigente, pero contra
      // una fecha cualquiera en vez de contra hoy. Va en el WHERE y no en
      // memoria porque son fechas de texto contra fechas de texto -aaaa-mm-dd
      // ordena igual lexicografica que cronologicamente- y esto barre toda la
      // asociacion, no un grupo.
      const filas = core.bd
        .select()
        .from(pertenencias)
        .innerJoin(personas, eq(personas.id, pertenencias.personaId))
        .where(
          and(
            lte(pertenencias.desde, fecha),
            or(isNull(pertenencias.hasta), gte(pertenencias.hasta, fecha)),
          ),
        )
        .all()

      return filas.map((fila) => ({
        persona: fila.personas,
        grupoId: fila.pertenencias.grupoId,
      }))
    },
  }
  return servicio
}
