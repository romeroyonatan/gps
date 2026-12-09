import { alcanceDe, type Context } from '@gps/core'
import { type Builder, enumCompartido } from '@gps/core/graphql'
import { TIPOS_DE_CARGO, type TipoDeCargo } from '@gps/personas/dominio'
import { type Adjunto, ESTADOS, type Estado, type Permiso } from '../dominio/modelos'
import { numeroDeExpediente } from '../dominio/permisos'
import type { EstadoDeFirma } from './firmas'
import type { ServicioDeSalidas } from './servicio'

export function registrarSchema(builder: Builder): void {
  const EstadoRef = builder.enumType('EstadoDePermiso', {
    description: 'Por donde va un permiso de salida.',
    values: ESTADOS as unknown as readonly Estado[],
  })

  // enumCompartido: personas declara el mismo enum para los cargos de una
  // persona, y Pothos aborta si un nombre se registra dos veces.
  const CargoRef = enumCompartido(
    builder,
    'TipoDeCargo',
    TIPOS_DE_CARGO.map((cargo) => cargo.id),
    'Los cargos de la asociacion.',
  )

  const FirmaRef = builder.objectRef<EstadoDeFirma>('EstadoDeFirma').implement({
    description: 'Como esta una de las tres firmas de un permiso.',
    fields: (t) => ({
      cargo: t.field({ type: CargoRef, resolve: (estado) => estado.cargo }),
      nombreDelCargo: t.exposeString('nombreDelCargo'),
      quien: t.string({
        nullable: true,
        description: 'Quien firmo, o quien ocupa el cargo hoy. Vacío si nadie lo ocupa.',
        resolve: (estado) =>
          estado.quien ? `${estado.quien.apellidos}, ${estado.quien.nombres}` : null,
      }),
      firmada: t.boolean({ resolve: (estado) => estado.firma !== null }),
      modo: t.string({
        nullable: true,
        description: 'app o papel. Vacío si todavía no firmó.',
        resolve: (estado) => estado.firma?.modo ?? null,
      }),
      fecha: t.string({ nullable: true, resolve: (estado) => estado.firma?.fecha ?? null }),
      verificada: t.boolean({
        nullable: true,
        description:
          'Si el sello cierra. Vacío cuando no hay firma o cuando se firmó en papel, que no lleva sello.',
        resolve: (estado) => estado.verificada,
      }),
    }),
  })

  const AdjuntoRef = builder.objectRef<Adjunto>('Adjunto').implement({
    description: 'Un archivo colgado del permiso: una planificacion, un croquis.',
    fields: (t) => ({
      id: t.exposeID('id'),
      archivoId: t.exposeID('archivoId'),
      // El nombre y el tipo los tiene archivos, no salidas: una lista que diga
      // "archivo_01a0..." no le sirve a nadie.
      nombre: t.string({
        resolve: async (adjunto, _args, contexto) =>
          (await contexto.archivos.obtener(adjunto.archivoId))?.nombre ?? 'archivo',
      }),
      tipo: t.string({
        nullable: true,
        resolve: async (adjunto, _args, contexto) =>
          (await contexto.archivos.obtener(adjunto.archivoId))?.tipo ?? null,
      }),
      url: t.string({
        description: 'Por donde se descarga. Ruta y no bytes: un binario no viaja por GraphQL.',
        resolve: (adjunto) => `/archivos/${adjunto.archivoId}`,
      }),
    }),
  })

  type Acta = Awaited<ReturnType<ServicioDeSalidas['emitirActa']>>
  const ActaRef = builder.objectRef<Acta>('ActaDeSalida').implement({
    fields: (t) => ({
      id: t.exposeID('id'),
      revision: t.exposeInt('revision'),
      ambito: t.exposeString('ambito'),
      fecha: t.string({ resolve: (acta) => acta.creadoEn.toISOString() }),
      url: t.string({ resolve: (acta) => `/archivos/${acta.archivoId}` }),
    }),
  })
  const VigenteRef = builder
    .objectRef<Awaited<ReturnType<ServicioDeSalidas['datosVigentes']>>>('DatosVigentesDeSalida')
    .implement({
      fields: (t) => ({
        lugar: t.string({ resolve: ({ permiso }) => permiso.lugar }),
        direccion: t.string({ resolve: ({ permiso }) => permiso.direccion }),
        localidad: t.string({ resolve: ({ permiso }) => permiso.localidad }),
        provincia: t.string({ resolve: ({ permiso }) => permiso.provincia }),
        recorrido: t.string({ nullable: true, resolve: ({ permiso }) => permiso.recorrido }),
        actas: t.field({ type: [ActaRef], resolve: ({ historial }) => historial }),
      }),
    })
  const PermisoRef = builder.objectRef<Permiso>('Permiso').implement({
    description: 'Un permiso de salida: lo que un grupo presenta para salir o acampar.',
    fields: (t) => ({
      id: t.exposeID('id'),
      estado: t.field({ type: EstadoRef, resolve: (permiso) => permiso.estado }),
      lugar: t.exposeString('lugar'),
      direccion: t.exposeString('direccion'),
      localidad: t.exposeString('localidad'),
      provincia: t.exposeString('provincia'),
      desde: t.exposeString('desde'),
      hasta: t.exposeString('hasta'),
      comoSeViaja: t.exposeString('comoSeViaja', { nullable: true }),
      responsableId: t.exposeID('responsableId', { nullable: true }),
      telefono: t.exposeString('telefono'),
      recorrido: t.exposeString('recorrido', { nullable: true }),
      participacionId: t.exposeID('participacionId', { nullable: true }),
      responsableGeneral: t.exposeString('responsableGeneral', { nullable: true }),
      datosVigentes: t.field({
        type: VigenteRef,
        resolve: (permiso, _args, ctx) => ctx.salidas.datosVigentes(alcanceDe(ctx), permiso.id),
      }),
      nominaVigente: t.field({
        type: [EmitidoRef],
        resolve: async (permiso, _args, ctx) => [
          ...(await ctx.salidas.listarNominaVigente(alcanceDe(ctx), permiso.id)),
        ],
      }),
      expediente: t.string({
        description: 'El número de la serie: SAL-2026-0147. Null mientras sea borrador.',
        nullable: true,
        resolve: (permiso) => numeroDeExpediente(permiso),
      }),
      pdfId: t.exposeID('pdfId', { nullable: true }),
      reemplazaA: t.exposeID('reemplazaA', { nullable: true }),
      unidadIds: t.idList({
        description: 'Qué unidades del grupo van.',
        resolve: (permiso, _args, contexto) => [...contexto.salidas.unidadesElegidas(permiso.id)],
      }),
      participantes: t.field({
        type: [ParticipanteRef],
        description: 'Los elegidos mientras es borrador.',
        resolve: async (permiso, _args, contexto) => [
          ...(await contexto.salidas.listarParticipantes(alcanceDe(contexto), permiso.id)),
        ],
      }),
      emitidos: t.field({
        type: [EmitidoRef],
        description: 'Los que figuran en el papel, tal como estaban al emitirse.',
        resolve: async (permiso, _args, contexto) => [
          ...(await contexto.salidas.listarParticipantesEmitidos(alcanceDe(contexto), permiso.id)),
        ],
      }),
      firmas: t.field({
        type: [FirmaRef],
        resolve: async (permiso, _args, contexto) => [
          ...(await contexto.salidas.estadoDeLasFirmas(alcanceDe(contexto), permiso.id)),
        ],
      }),
      adjuntos: t.field({
        type: [AdjuntoRef],
        resolve: async (permiso, _args, contexto) => [
          ...(await contexto.salidas.listarAdjuntos(alcanceDe(contexto), permiso.id)),
        ],
      }),
    }),
  })

  const ParticipanteRef = builder
    .objectRef<{ personaId: string; marca: string }>('Participante')
    .implement({
      fields: (t) => ({
        personaId: t.exposeID('personaId'),
        marca: t.exposeString('marca'),
      }),
    })

  const EmitidoRef = builder
    .objectRef<{
      personaId: string
      marca: string
      nombres: string
      apellidos: string
      numeroDeDocumento: string
      unidad: string
    }>('ParticipanteEmitido')
    .implement({
      fields: (t) => ({
        personaId: t.exposeID('personaId'),
        marca: t.exposeString('marca'),
        nombres: t.exposeString('nombres'),
        apellidos: t.exposeString('apellidos'),
        numeroDeDocumento: t.exposeString('numeroDeDocumento'),
        unidad: t.exposeString('unidad'),
      }),
    })

  const EmisionRef = builder
    .objectRef<{ permiso: Permiso; avisos: readonly { mensaje: string }[] }>('Emision')
    .implement({
      description: 'El permiso emitido y lo que el sistema quiere decir sin impedirlo.',
      fields: (t) => ({
        permiso: t.field({ type: PermisoRef, resolve: (emision) => emision.permiso }),
        avisos: t.stringList({ resolve: (emision) => emision.avisos.map((uno) => uno.mensaje) }),
      }),
    })

  builder.queryField('permisos', (t) =>
    t.field({
      type: [PermisoRef],
      description: 'Los permisos de un grupo, del más próximo al más viejo.',
      args: { grupoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) => [
        ...(await contexto.salidas.listarPermisos(alcanceDe(contexto), String(args.grupoId))),
      ],
    }),
  )

  builder.queryField('permiso', (t) =>
    t.field({
      type: PermisoRef,
      nullable: true,
      args: { id: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.salidas.obtenerPermiso(alcanceDe(contexto), String(args.id)),
    }),
  )

  builder.mutationField('crearPermiso', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        grupoId: t.arg.id({ required: true }),
        lugar: t.arg.string({ required: true }),
        direccion: t.arg.string({ required: true }),
        localidad: t.arg.string({ required: true }),
        provincia: t.arg.string({ required: true }),
        telefono: t.arg.string({ required: true }),
        desde: t.arg.string({ required: true }),
        hasta: t.arg.string({ required: true }),
        comoSeViaja: t.arg.string(),
        recorrido: t.arg.string(),
      },
      resolve: async (_padre, args, contexto) =>
        await contexto.salidas.crearPermiso(alcanceDe(contexto), String(args.grupoId), {
          lugar: args.lugar,
          direccion: args.direccion,
          localidad: args.localidad,
          provincia: args.provincia,
          telefono: args.telefono,
          desde: args.desde,
          hasta: args.hasta,
          comoSeViaja: args.comoSeViaja ?? null,
          recorrido: args.recorrido ?? null,
        }),
    }),
  )

  type Evento = Awaited<ReturnType<ServicioDeSalidas['crearEvento']>> & { actas?: Acta[] }
  const EventoRef = builder.objectRef<Evento>('EventoCompartido').implement({
    fields: (t) => ({
      id: t.exposeID('id'),
      distritoId: t.exposeID('distritoId', { nullable: true }),
      nombre: t.exposeString('nombre'),
      lugar: t.exposeString('lugar'),
      direccion: t.exposeString('direccion'),
      localidad: t.exposeString('localidad'),
      provincia: t.exposeString('provincia'),
      telefono: t.exposeString('telefono'),
      responsableGeneral: t.exposeString('responsableGeneral'),
      actas: t.field({ type: [ActaRef], resolve: (evento) => evento.actas ?? [] }),
      desde: t.exposeString('desde'),
      hasta: t.exposeString('hasta'),
      recorrido: t.exposeString('recorrido', { nullable: true }),
    }),
  })
  const ParticipacionRef = builder
    .objectRef<Awaited<ReturnType<ServicioDeSalidas['estadoDeParticipaciones']>>[number]>(
      'ParticipacionDeEvento',
    )
    .implement({
      fields: (t) => ({
        id: t.exposeID('id'),
        grupoId: t.exposeID('grupoId'),
        va: t.boolean({ resolve: ({ retiradoEn }) => retiradoEn === null }),
        permisoFirmado: t.exposeBoolean('permisoFirmado'),
      }),
    })
  const SedeInput = builder.inputType('SedeDeSalidaInput', {
    fields: (t) => ({
      lugar: t.string({ required: true }),
      direccion: t.string({ required: true }),
      localidad: t.string({ required: true }),
      provincia: t.string({ required: true }),
    }),
  })
  const AmbitoActa = enumCompartido(
    builder,
    'AmbitoDeActa',
    ['evento', 'permiso'] as const,
    'Recurso al que pertenece el acta.',
  )
  builder.queryField('eventosCompartidos', (t) =>
    t.field({
      type: [EventoRef],
      resolve: (_padre, _args, ctx) => ctx.salidas.listarEventos(alcanceDe(ctx)),
    }),
  )
  builder.queryField('participacionesDeEvento', (t) =>
    t.field({
      type: [ParticipacionRef],
      args: { eventoId: t.arg.id({ required: true }), grupoId: t.arg.id() },
      resolve: (_padre, args, ctx) =>
        ctx.salidas.estadoDeParticipaciones(
          alcanceDe(ctx),
          String(args.eventoId),
          args.grupoId == null ? undefined : String(args.grupoId),
        ),
    }),
  )
  builder.mutationField('crearEvento', (t) =>
    t.field({
      type: EventoRef,
      args: {
        distritoId: t.arg.id(),
        sede: t.arg({ type: SedeInput, required: true }),
        nombre: t.arg.string({ required: true }),
        telefono: t.arg.string({ required: true }),
        responsableGeneral: t.arg.string({ required: true }),
        desde: t.arg.string({ required: true }),
        hasta: t.arg.string({ required: true }),
        recorrido: t.arg.string(),
      },
      resolve: (_padre, args, ctx) =>
        ctx.salidas.crearEvento(alcanceDe(ctx), {
          ...args.sede,
          nombre: args.nombre,
          distritoId: args.distritoId == null ? null : String(args.distritoId),
          telefono: args.telefono,
          responsableGeneral: args.responsableGeneral,
          desde: args.desde,
          hasta: args.hasta,
          recorrido: args.recorrido ?? null,
        }),
    }),
  )
  builder.mutationField('registrarAviso', (t) =>
    t.boolean({
      args: {
        eventoId: t.arg.id({ required: true }),
        grupoId: t.arg.id({ required: true }),
        va: t.arg.boolean({ required: true }),
      },
      resolve: async (_padre, args, ctx) => {
        await ctx.salidas.registrarAviso(
          alcanceDe(ctx),
          String(args.eventoId),
          String(args.grupoId),
          args.va,
        )
        return true
      },
    }),
  )
  builder.mutationField('crearPermisoDeEvento', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        grupoId: t.arg.id({ required: true }),
        participacionId: t.arg.id({ required: true }),
        comoSeViaja: t.arg.string(),
      },
      resolve: (_padre, args, ctx) =>
        ctx.salidas.crearPermisoDeEvento(
          alcanceDe(ctx),
          String(args.grupoId),
          String(args.participacionId),
          args.comoSeViaja,
        ),
    }),
  )
  builder.mutationField('emitirActa', (t) =>
    t.field({
      type: ActaRef,
      args: {
        ambito: t.arg({ type: AmbitoActa, required: true }),
        recursoId: t.arg.id({ required: true }),
        sede: t.arg({ type: SedeInput }),
        recorrido: t.arg.string(),
        personaIds: t.arg.idList(),
      },
      resolve: (_padre, args, ctx) =>
        ctx.salidas.emitirActa(alcanceDe(ctx), args.ambito, String(args.recursoId), {
          ...(args.sede ? { sede: args.sede } : {}),
          ...(args.recorrido !== undefined ? { recorrido: args.recorrido } : {}),
          ...(args.personaIds ? { personaIds: args.personaIds.map(String) } : {}),
        }),
    }),
  )

  builder.mutationField('elegirResponsable', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        permisoId: t.arg.id({ required: true }),
        personaId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.elegirResponsable(
          alcanceDe(contexto),
          permisoId,
          String(args.personaId),
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('elegirUnidades', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        permisoId: t.arg.id({ required: true }),
        unidadIds: t.arg.idList({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.elegirUnidades(
          alcanceDe(contexto),
          permisoId,
          args.unidadIds.map(String),
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('agregarParticipante', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        permisoId: t.arg.id({ required: true }),
        personaId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.agregarParticipante(
          alcanceDe(contexto),
          permisoId,
          String(args.personaId),
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('quitarParticipante', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        permisoId: t.arg.id({ required: true }),
        personaId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.quitarParticipante(
          alcanceDe(contexto),
          permisoId,
          String(args.personaId),
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('emitirPermiso', (t) =>
    t.field({
      type: EmisionRef,
      args: { permisoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.salidas.emitir(alcanceDe(contexto), String(args.permisoId)),
    }),
  )

  builder.mutationField('firmarEnApp', (t) =>
    t.field({
      type: PermisoRef,
      description: 'Registra una firma dibujada. `trazos` es el JSON de los trazos normalizados.',
      args: {
        permisoId: t.arg.id({ required: true }),
        cargo: t.arg({ type: CargoRef, required: true }),
        trazos: t.arg.string({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.firmarEnApp(
          alcanceDe(contexto),
          permisoId,
          args.cargo as TipoDeCargo,
          {
            trazos: JSON.parse(args.trazos),
          },
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('firmarEnPapel', (t) =>
    t.field({
      type: PermisoRef,
      description: 'Declara qué cargos firmaron el escaneo que se subió.',
      args: {
        permisoId: t.arg.id({ required: true }),
        cargos: t.arg({ type: [CargoRef], required: true }),
        escaneoId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.firmarEnPapel(
          alcanceDe(contexto),
          permisoId,
          args.cargos as TipoDeCargo[],
          String(args.escaneoId),
        )
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('anularPermiso', (t) =>
    t.field({
      type: PermisoRef,
      args: { permisoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.salidas.anular(alcanceDe(contexto), String(args.permisoId)),
    }),
  )

  builder.mutationField('reEmitirPermiso', (t) =>
    t.field({
      type: PermisoRef,
      description: 'Crea un borrador nuevo con los datos de un permiso anulado.',
      args: { permisoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.salidas.reEmitir(alcanceDe(contexto), String(args.permisoId)),
    }),
  )

  builder.mutationField('quitarAdjuntoDePermiso', (t) =>
    t.field({
      type: PermisoRef,
      description: 'Saca un adjunto y borra su archivo. No toca las firmas.',
      args: {
        permisoId: t.arg.id({ required: true }),
        adjuntoId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.quitarAdjunto(alcanceDe(contexto), permisoId, String(args.adjuntoId))
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )

  builder.mutationField('adjuntarAPermiso', (t) =>
    t.field({
      type: PermisoRef,
      args: {
        permisoId: t.arg.id({ required: true }),
        archivoId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) => {
        const permisoId = String(args.permisoId)
        await contexto.salidas.adjuntar(alcanceDe(contexto), permisoId, String(args.archivoId))
        return await exigirPermiso(contexto, permisoId)
      },
    }),
  )
}

/** Las mutations devuelven el permiso releido: la pantalla necesita el estado
 *  nuevo y con esto no tiene que pedirlo aparte. Si no existe es un bug, no un
 *  caso: la operacion que acaba de correr lo tocaba. */
async function exigirPermiso(contexto: Context, permisoId: string): Promise<Permiso> {
  const permiso = await contexto.salidas.obtenerPermiso(alcanceDe(contexto), permisoId)
  if (!permiso)
    throw new Error(`El permiso ${permisoId} desaparecio entre la operacion y la lectura.`)
  return permiso
}
