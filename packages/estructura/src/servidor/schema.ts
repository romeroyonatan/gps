import { alcanceDe } from '@gps/core'
import { type Builder, enumCompartido } from '@gps/core/graphql'
import type {
  Distrito,
  DistritoConGrupos,
  Grupo,
  GrupoConUnidades,
  Unidad,
} from '../dominio/modelos'
import { RAMAS } from '../dominio/ramas'
import { nombreDeLaUnidad } from '../dominio/unidades'

export function registrarSchema(builder: Builder): void {
  // enumCompartido y no builder.enumType porque personas declara el mismo enum
  // para la rama de la pertenencia, y Pothos aborta si un nombre se registra dos
  // veces. Los valores son los ids del dominio, en minuscula y no gritados como
  // manda la convencion de GraphQL: asi lo que viaja por la red es el id, y la
  // pantalla saca nombre y rango etario de RAMAS sin tabla de traduccion.
  const RamaRef = enumCompartido(
    builder,
    'Rama',
    RAMAS.map((rama) => rama.id),
    'Ramas en que la asociacion divide a sus miembros por edad.',
  )

  // El sexo va como enum y no como string por lo mismo que la rama: el conjunto
  // es cerrado y asi el <select> no necesita su propia query.
  const SexoRef = enumCompartido(
    builder,
    'SexoDeUnidad',
    ['masculina', 'femenina', 'mixta'],
    'Como esta compuesta una unidad. Es un hecho del grupo, no de sus personas.',
  )

  const UnidadRef = builder.objectRef<Unidad>('Unidad').implement({
    description: 'Una unidad del grupo: la Manada, una de las dos Tropas, el Clan.',
    fields: (t) => ({
      id: t.exposeID('id'),
      rama: t.field({ type: RamaRef, resolve: (unidad) => unidad.rama }),
      sexo: t.field({ type: SexoRef, resolve: (unidad) => unidad.sexo }),
      nombre: t.exposeString('nombre', { description: 'El nombre propio: "San Jorge".' }),
      nombreParaMostrar: t.string({
        description: 'El tipo de unidad de su rama, su nombre y su sexo, ya compuestos.',
        resolve: nombreDeLaUnidad,
      }),
    }),
  })

  const GrupoRef = builder.objectRef<GrupoConUnidades>('Grupo').implement({
    description: 'Un grupo scout y las unidades que tiene abiertas.',
    fields: (t) => ({
      id: t.exposeID('id'),
      numero: t.exposeInt('numero'),
      nombre: t.exposeString('nombre'),
      cerrado: t.boolean({ resolve: (grupo) => grupo.cerradoEn !== null }),
      unidades: t.field({
        type: [UnidadRef],
        description:
          'De menor a mayor edad y, dentro de una rama, por nombre. Vacia si el grupo no abrio ninguna.',
        resolve: (grupo) => [...grupo.unidades],
      }),
    }),
  })

  const DistritoRef = builder.objectRef<DistritoConGrupos>('Distrito').implement({
    description: 'Un distrito de la diocesis, con sus grupos.',
    fields: (t) => ({
      id: t.exposeID('id'),
      numero: t.exposeInt('numero'),
      zona: t.exposeString('zona'),
      cerrado: t.boolean({ resolve: (distrito) => distrito.cerradoEn !== null }),
      grupos: t.field({ type: [GrupoRef], resolve: (distrito) => [...distrito.grupos] }),
    }),
  })

  builder.queryField('distritos', (t) =>
    t.field({
      type: [DistritoRef],
      description: 'El árbol de la diócesis: distritos, sus grupos y sus unidades.',
      args: { incluirCerrados: t.arg.boolean({ required: false }) },
      resolve: async (_padre, args, contexto) => [
        ...(await contexto.estructura.listarDistritos(
          alcanceDe(contexto),
          args.incluirCerrados ?? false,
        )),
      ],
    }),
  )
  builder.queryField('unidadesCerradas', (t) =>
    t.field({
      type: [UnidadRef],
      description: 'Las unidades históricas de un grupo, para que su jefatura decida reabrirlas.',
      args: { grupoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.estructura.unidadesCerradasDeGrupo(
          alcanceDe(contexto),
          String(args.grupoId),
        ),
    }),
  )

  const comoDistrito = (distrito: Distrito): DistritoConGrupos => ({ ...distrito, grupos: [] })
  const comoGrupo = (grupo: Grupo): GrupoConUnidades => ({ ...grupo, unidades: [] })

  builder.mutationField('crearDistrito', (t) =>
    t.field({
      type: DistritoRef,
      args: { numero: t.arg.int({ required: true }), zona: t.arg.string({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        comoDistrito(
          await contexto.estructura.crearDistrito(alcanceDe(contexto), {
            numero: args.numero,
            zona: args.zona,
          }),
        ),
    }),
  )
  builder.mutationField('cerrarDistrito', (t) =>
    t.boolean({
      args: { distritoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) => {
        await contexto.estructura.cerrarDistrito(alcanceDe(contexto), String(args.distritoId))
        return true
      },
    }),
  )
  builder.mutationField('reabrirDistrito', (t) =>
    t.field({
      type: DistritoRef,
      args: { distritoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        comoDistrito(
          await contexto.estructura.reabrirDistrito(alcanceDe(contexto), String(args.distritoId)),
        ),
    }),
  )
  builder.mutationField('corregirDistrito', (t) =>
    t.field({
      type: DistritoRef,
      args: {
        distritoId: t.arg.id({ required: true }),
        zona: t.arg.string({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        comoDistrito(
          await contexto.estructura.corregirDistrito(
            alcanceDe(contexto),
            String(args.distritoId),
            args.zona,
          ),
        ),
    }),
  )

  builder.mutationField('crearGrupo', (t) =>
    t.field({
      type: GrupoRef,
      args: {
        numero: t.arg.int({ required: true }),
        nombre: t.arg.string({ required: true }),
        distritoId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        comoGrupo(
          await contexto.estructura.crearGrupo(alcanceDe(contexto), {
            numero: args.numero,
            nombre: args.nombre,
            distritoId: String(args.distritoId),
          }),
        ),
    }),
  )
  builder.mutationField('cerrarGrupo', (t) =>
    t.boolean({
      args: { grupoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) => {
        await contexto.estructura.cerrarGrupo(alcanceDe(contexto), String(args.grupoId))
        return true
      },
    }),
  )
  builder.mutationField('reabrirGrupo', (t) =>
    t.field({
      type: GrupoRef,
      args: { grupoId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        comoGrupo(
          await contexto.estructura.reabrirGrupo(alcanceDe(contexto), String(args.grupoId)),
        ),
    }),
  )
  builder.mutationField('corregirGrupo', (t) =>
    t.field({
      type: GrupoRef,
      args: {
        grupoId: t.arg.id({ required: true }),
        nombre: t.arg.string({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        comoGrupo(
          await contexto.estructura.corregirGrupo(
            alcanceDe(contexto),
            String(args.grupoId),
            args.nombre,
          ),
        ),
    }),
  )
  builder.mutationField('pasarGrupoDeDistrito', (t) =>
    t.field({
      type: GrupoRef,
      args: {
        grupoId: t.arg.id({ required: true }),
        distritoId: t.arg.id({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        comoGrupo(
          await contexto.estructura.pasarGrupoDeDistrito(
            alcanceDe(contexto),
            String(args.grupoId),
            String(args.distritoId),
          ),
        ),
    }),
  )
  builder.mutationField('abrirUnidad', (t) =>
    t.field({
      type: UnidadRef,
      description: 'Abre una unidad en un grupo administrado por la jefatura o Secretaría.',
      args: {
        grupoId: t.arg.id({ required: true }),
        rama: t.arg({ type: RamaRef, required: true }),
        sexo: t.arg({ type: SexoRef, required: true }),
        nombre: t.arg.string({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        await contexto.estructura.abrirUnidad(alcanceDe(contexto), {
          grupoId: String(args.grupoId),
          rama: args.rama,
          sexo: args.sexo,
          nombre: args.nombre,
        }),
    }),
  )
  builder.mutationField('reabrirUnidad', (t) =>
    t.field({
      type: UnidadRef,
      description: 'Reabre la misma unidad y conserva sus períodos anteriores.',
      args: { unidadId: t.arg.id({ required: true }) },
      resolve: async (_padre, args, contexto) =>
        await contexto.estructura.reabrirUnidad(alcanceDe(contexto), String(args.unidadId)),
    }),
  )
  builder.mutationField('renombrarUnidad', (t) =>
    t.field({
      type: UnidadRef,
      description: 'Cambia el nombre propio de una unidad sin alterar su rama, sexo ni gente.',
      args: {
        unidadId: t.arg.id({ required: true }),
        nombre: t.arg.string({ required: true }),
      },
      resolve: async (_padre, args, contexto) =>
        await contexto.estructura.renombrarUnidad(
          alcanceDe(contexto),
          String(args.unidadId),
          args.nombre,
        ),
    }),
  )
}
