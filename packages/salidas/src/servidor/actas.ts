import type { Archivos } from '@gps/archivos/dominio'
import type { Alcance, Core } from '@gps/core'
import { documentoDeterminista } from '@gps/core/pdf'
import { type Estructura, nombreDeLaUnidad } from '@gps/estructura/dominio'
import type { Personas } from '@gps/personas/dominio'
import { and, eq } from 'drizzle-orm'
import type { CambioDeActa, Permiso } from '../dominio/modelos'
import { marcaSegunCategoria, numeroDeExpediente } from '../dominio/permisos'
import { puedeAdministrarPermisosDelGrupo, puedeOrganizar } from '../dominio/politicas'
import { type crearOperacionesDeBorrador, PermisoNoEditable } from './borradores'
import { actas, eventos, participaciones, participantesEmitidos, permisos } from './tablas'

type Sede = NonNullable<CambioDeActa['sede']>['nuevo']
export interface DatosDeActa {
  readonly sede?: Sede
  readonly recorrido?: string | null
  readonly personaIds?: readonly string[]
}

export function listarActas(core: Core, ambito: 'evento' | 'permiso', recursoId: string) {
  return core.bd
    .select()
    .from(actas)
    .where(and(eq(actas.ambito, ambito), eq(actas.recursoId, recursoId)))
    .orderBy(actas.revision)
    .all()
}

export function aplicarActas<T extends Sede & { recorrido: string | null }>(
  base: T,
  cambios: ReturnType<typeof listarActas>,
): T {
  const vigente = { ...base }
  for (const { cambio } of cambios) {
    Object.assign(vigente, cambio.sede?.nuevo)
    if (cambio.recorrido) vigente.recorrido = cambio.recorrido.nuevo
  }
  return vigente
}

export function eventoDeParticipacion(core: Core, participacionId: string) {
  const fila = core.bd
    .select({ evento: eventos })
    .from(participaciones)
    .innerJoin(eventos, eq(participaciones.eventoId, eventos.id))
    .where(eq(participaciones.id, participacionId))
    .get()
  if (!fila) throw new PermisoNoEditable('No se encontró el evento asociado.')
  const historial = listarActas(core, 'evento', fila.evento.id)
  return {
    evento: aplicarActas(fila.evento, historial),
    historial,
    revision: historial.at(-1)?.revision ?? 0,
  }
}

export function nominaVigente(core: Core, permisoId: string) {
  const original = core.bd
    .select()
    .from(participantesEmitidos)
    .where(eq(participantesEmitidos.permisoId, permisoId))
    .all()
  return [
    ...original,
    ...listarActas(core, 'permiso', permisoId).flatMap(
      ({ cambio }) => cambio.incorporaciones ?? [],
    ),
  ]
}

async function pdfDelActa(titulo: string, autor: string, fecha: Date, cambio: CambioDeActa) {
  const { documento, normal } = await documentoDeterminista()
  let pagina = documento.addPage()
  let y = 780
  const sede = (lugar: Sede) =>
    `${lugar.lugar}, ${lugar.direccion}, ${lugar.localidad}, ${lugar.provincia}`
  const parrafos = [
    'Acta de modificación',
    titulo,
    `${fecha.toISOString()} | Emitida por ${autor}`,
    '',
    ...(cambio.sede
      ? [`Sede anterior: ${sede(cambio.sede.anterior)}`, `Sede nueva: ${sede(cambio.sede.nuevo)}`]
      : []),
    ...(cambio.recorrido
      ? [
          `Recorrido anterior: ${cambio.recorrido.anterior ?? 'Sin recorrido registrado'}`,
          `Recorrido nuevo: ${cambio.recorrido.nuevo ?? 'Sin recorrido registrado'}`,
        ]
      : []),
    ...(cambio.incorporaciones
      ? [
          'Personas incorporadas:',
          ...cambio.incorporaciones.map(
            (p) =>
              `${p.apellidos}, ${p.nombres} | ${p.tipoDeDocumento.toUpperCase()} ${p.numeroDeDocumento}`,
          ),
        ]
      : []),
  ]
  for (const parrafo of parrafos) {
    const texto = Array.from(parrafo.normalize('NFC'), (letra) =>
      normal.getCharacterSet().includes(letra.codePointAt(0) ?? 0) ? letra : ' ',
    ).join('')
    for (const renglon of texto.match(/.{1,85}(?:\s|$)|.{1,85}/g) ?? ['']) {
      if (y < 55) {
        pagina = documento.addPage()
        y = 780
      }
      if (renglon)
        pagina.drawText(renglon.trim(), { x: 48, y, size: 10, font: normal, maxWidth: 480 })
      y -= 17
    }
  }
  return documento.save()
}

export function crearOperacionesDeActas(
  core: Core,
  estructura: Estructura,
  personas: Personas,
  archivos: Archivos,
  borradores: ReturnType<typeof crearOperacionesDeBorrador>,
) {
  return {
    async emitirActa(
      alcance: Alcance,
      ambito: 'evento' | 'permiso',
      recursoId: string,
      datos: DatosDeActa,
    ) {
      const permiso =
        ambito === 'permiso'
          ? core.bd.select().from(permisos).where(eq(permisos.id, recursoId)).get()
          : undefined
      const evento =
        ambito === 'evento'
          ? core.bd.select().from(eventos).where(eq(eventos.id, recursoId)).get()
          : undefined
      const base = permiso ?? evento
      if (
        !base ||
        (permiso && !puedeAdministrarPermisosDelGrupo(alcance.actor, permiso.grupoId)) ||
        (evento && !puedeOrganizar(alcance.actor, evento.distritoId))
      )
        throw new PermisoNoEditable('No tenés acceso para emitir esta acta.')
      if (permiso && permiso.estado !== 'firmado')
        throw new PermisoNoEditable('Solo se modifica por acta un permiso firmado.')
      if ((datos.sede && permiso?.participacionId) || (evento && datos.personaIds?.length)) {
        throw new PermisoNoEditable('Ese cambio no corresponde al ámbito del acta.')
      }
      const anteriores = listarActas(core, ambito, recursoId)
      const vigente = aplicarActas(base, anteriores)
      const anterior = {
        lugar: vigente.lugar,
        direccion: vigente.direccion,
        localidad: vigente.localidad,
        provincia: vigente.provincia,
      }
      const sede = datos.sede && {
        lugar: datos.sede.lugar.trim(),
        direccion: datos.sede.direccion.trim(),
        localidad: datos.sede.localidad.trim(),
        provincia: datos.sede.provincia.trim(),
      }
      if (sede && Object.values(sede).some((valor) => !valor))
        throw new PermisoNoEditable('Completá todos los datos de la sede.')
      const recorrido = datos.recorrido?.trim() || null
      const ids = datos.personaIds ?? []
      const incorporaciones =
        permiso && ids.length ? await fotografiarIncorporaciones(permiso, ids) : []
      const cambio: CambioDeActa = {
        ...(sede && Object.values(sede).some((valor, i) => valor !== Object.values(anterior)[i])
          ? { sede: { anterior, nuevo: sede } }
          : {}),
        ...(datos.recorrido !== undefined && recorrido !== vigente.recorrido
          ? { recorrido: { anterior: vigente.recorrido, nuevo: recorrido } }
          : {}),
        ...(incorporaciones.length ? { incorporaciones } : {}),
      }
      if (!Object.keys(cambio).length)
        throw new PermisoNoEditable('El acta tiene que registrar algún cambio.')
      const id = core.nuevoId('acta')
      const creadoEn = core.reloj.ahora()
      const personaId = alcance.actor.personaId
      const nombre = await personas.nombreDe(personaId)
      const revision = (anteriores.at(-1)?.revision ?? 0) + 1
      const referencia = permiso
        ? (numeroDeExpediente(permiso) ?? permiso.id)
        : (evento?.nombre ?? recursoId)
      const contenido = await pdfDelActa(
        `${referencia} | Acta ${revision} | ${id}`,
        nombre ? `${nombre.nombres} ${nombre.apellidos}` : personaId,
        creadoEn,
        cambio,
      )
      const archivo = await archivos.guardarContenido({
        nombre: `${id}.pdf`,
        tipo: 'application/pdf',
        contenido,
        modulo: 'salidas',
        recursoId: id,
      })
      try {
        return core.bd.transaction((tx) => {
          const ultima = tx
            .select({ revision: actas.revision })
            .from(actas)
            .where(
              and(
                eq(actas.ambito, ambito),
                eq(actas.recursoId, recursoId),
                eq(actas.revision, revision),
              ),
            )
            .get()
          const actual =
            permiso &&
            tx
              .select({ estado: permisos.estado })
              .from(permisos)
              .where(eq(permisos.id, permiso.id))
              .get()
          if (ultima || (permiso && actual?.estado !== 'firmado'))
            throw new PermisoNoEditable('Los datos cambiaron. Volvé a revisar y emitir el acta.')
          const acta = tx
            .insert(actas)
            .values({
              id,
              ambito,
              recursoId,
              revision,
              personaId,
              archivoId: archivo.id,
              cambio,
              creadoEn,
            })
            .returning()
            .get()
          core.auditoria.registrar(
            {
              actorPersonaId: personaId,
              modulo: 'salidas',
              accion: 'emitirActa',
              elevado: alcance.actor.estaElevado,
              entidadTipo: 'acta',
              entidadId: id,
              ...(permiso ? { grupoId: permiso.grupoId } : {}),
              resumen: { ambito, recursoId, revision, campos: Object.keys(cambio) },
            },
            tx,
          )
          return acta
        })
      } catch (error) {
        await archivos.eliminar(archivo.id, 'salidas', id)
        throw error
      }
    },
  }

  async function fotografiarIncorporaciones(permiso: Permiso, ids: readonly string[]) {
    const vigentes = new Set(nominaVigente(core, permiso.id).map(({ personaId }) => personaId))
    if (new Set(ids).size !== ids.length || ids.some((id) => vigentes.has(id))) {
      throw new PermisoNoEditable(
        'Ya hay una persona de esa lista en la nómina vigente o está repetida.',
      )
    }
    const grupo = await estructura.obtenerGrupo(permiso.grupoId)
    if (!grupo) throw new PermisoNoEditable('El grupo ya no está abierto.')
    const candidatos = await borradores.quienesPuedenIr(
      permiso.grupoId,
      permiso.desde,
      borradores.unidadesElegidas(permiso.id),
    )
    return ids.map((id) => {
      const miembro = candidatos.find(({ persona }) => persona.id === id)
      if (!miembro)
        throw new PermisoNoEditable('La persona incorporada no puede ir con este grupo.')
      const { persona, categoria, unidadId } = miembro
      const unidad = grupo.unidades.find(({ id }) => id === unidadId)
      return {
        permisoId: permiso.id,
        personaId: id,
        marca: marcaSegunCategoria(categoria),
        nombres: persona.nombres,
        apellidos: persona.apellidos,
        tipoDeDocumento: persona.tipoDeDocumento,
        numeroDeDocumento: persona.numeroDeDocumento,
        unidad: unidad ? nombreDeLaUnidad(unidad) : '—',
      }
    })
  }
}
