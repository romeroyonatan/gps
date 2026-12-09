import type { Alcance, Core } from '@gps/core'
import type { Estructura } from '@gps/estructura/dominio'
import { and, desc, eq, exists } from 'drizzle-orm'
import { validarDatos } from '../dominio/permisos'
import { puedeAdministrarPermisosDelGrupo, puedeOrganizar } from '../dominio/politicas'
import { aplicarActas, listarActas } from './actas'
import { PermisoInvalido } from './borradores'
import { eventos, participaciones, permisos } from './tablas'

export type DatosDelEvento = Omit<typeof eventos.$inferInsert, 'id' | 'creadoEn' | 'actualizadoEn'>

export function crearOperacionesDeEventos(core: Core, estructura: Estructura) {
  function buscarEvento(id: string) {
    return core.bd.select().from(eventos).where(eq(eventos.id, id)).get()
  }

  return {
    async crearEvento(alcance: Alcance, datos: DatosDelEvento) {
      const distritoId = datos.distritoId ?? null
      if (
        !puedeOrganizar(alcance.actor, distritoId) ||
        (distritoId !== null && !(await estructura.distritoEstaAbierto(distritoId)))
      ) {
        throw new Error('No tenés acceso para crear un evento en ese ámbito.')
      }
      const problemas = validarDatos(datos)
      if (problemas.length) throw new PermisoInvalido(problemas)
      const nombre = datos.nombre.trim()
      const responsableGeneral = datos.responsableGeneral.trim()
      if (!nombre || !responsableGeneral)
        throw new Error('Completá el nombre y el responsable del evento.')
      const ahora = core.reloj.ahora()
      const id = core.nuevoId('evento')
      return core.bd.transaction((tx) => {
        const evento = tx
          .insert(eventos)
          .values({
            id,
            distritoId,
            nombre,
            responsableGeneral,
            lugar: datos.lugar.trim(),
            direccion: datos.direccion.trim(),
            localidad: datos.localidad.trim(),
            provincia: datos.provincia.trim(),
            telefono: datos.telefono.trim(),
            desde: datos.desde,
            hasta: datos.hasta,
            recorrido: datos.recorrido?.trim() || null,
            creadoEn: ahora,
            actualizadoEn: ahora,
          })
          .returning()
          .get()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'salidas',
            accion: 'crearEvento',
            elevado: alcance.actor.estaElevado,
            entidadTipo: 'evento',
            entidadId: id,
            resumen: { nombre, distritoId },
          },
          tx,
        )
        return evento
      })
    },

    async listarEventos(alcance: Alcance) {
      const funciones = alcance.actor.roles
      const grupos = await estructura.listarGrupos()
      const distritosDeGrupo = new Set(
        grupos
          .filter(
            (grupo) =>
              !grupo.cerradoEn &&
              funciones.some(({ ambito }) => ambito.tipo === 'grupo' && ambito.id === grupo.id),
          )
          .map(({ distritoId }) => distritoId),
      )
      return core.bd
        .select()
        .from(eventos)
        .orderBy(desc(eventos.desde), eventos.id)
        .all()
        .filter(
          ({ distritoId }) =>
            alcance.esAdministrador ||
            puedeOrganizar(alcance.actor, distritoId) ||
            (distritoId === null ? distritosDeGrupo.size > 0 : distritosDeGrupo.has(distritoId)),
        )
        .map((evento) => {
          const actas = listarActas(core, 'evento', evento.id)
          return { ...aplicarActas(evento, actas), actas }
        })
    },

    async registrarAviso(alcance: Alcance, eventoId: string, grupoId: string, va: boolean) {
      if (!puedeAdministrarPermisosDelGrupo(alcance.actor, grupoId)) {
        throw new Error('No tenés acceso para gestionar la participación de ese grupo.')
      }
      const grupo = await estructura.obtenerGrupo(grupoId)
      const evento = buscarEvento(eventoId)
      if (
        !grupo ||
        !evento ||
        (evento.distritoId !== null && evento.distritoId !== grupo.distritoId)
      ) {
        throw new Error('Ese evento no está disponible para el grupo.')
      }
      return core.bd.transaction((tx) => {
        const anterior = tx
          .select()
          .from(participaciones)
          .where(and(eq(participaciones.eventoId, eventoId), eq(participaciones.grupoId, grupoId)))
          .get()
        if ((!anterior && !va) || (anterior && (anterior.retiradoEn === null) === va))
          return anterior ?? null
        const ahora = core.reloj.ahora()
        const retiradoEn = va ? null : ahora
        const participacion = anterior
          ? tx
              .update(participaciones)
              .set({ retiradoEn, actualizadoEn: ahora })
              .where(eq(participaciones.id, anterior.id))
              .returning()
              .get()
          : tx
              .insert(participaciones)
              .values({
                id: core.nuevoId('participacion'),
                eventoId,
                grupoId,
                creadoEn: ahora,
                actualizadoEn: ahora,
              })
              .returning()
              .get()
        core.auditoria.registrar(
          {
            actorPersonaId: alcance.actor.personaId,
            modulo: 'salidas',
            accion: 'registrarAviso',
            elevado: alcance.actor.estaElevado,
            grupoId,
            entidadTipo: 'participacion',
            entidadId: participacion.id,
            resumen: { eventoId },
            cambios: [
              {
                campo: 'va',
                anterior: anterior !== undefined && anterior.retiradoEn === null,
                nuevo: va,
              },
            ],
          },
          tx,
        )
        return participacion
      })
    },

    async puedeLeerEventoDesdePermiso(
      alcance: Alcance,
      eventoId: string,
      puedeLeer: (alcance: Alcance, grupoId: string) => Promise<boolean>,
    ) {
      const grupos = core.bd
        .selectDistinct({ grupoId: permisos.grupoId })
        .from(permisos)
        .innerJoin(participaciones, eq(participaciones.id, permisos.participacionId))
        .where(eq(participaciones.eventoId, eventoId))
        .all()
      for (const { grupoId } of grupos) if (await puedeLeer(alcance, grupoId)) return true
      return false
    },

    async estadoDeParticipaciones(alcance: Alcance, eventoId: string, grupoId?: string) {
      const evento = buscarEvento(eventoId)
      if (
        !evento ||
        (!puedeOrganizar(alcance.actor, evento.distritoId) &&
          (!grupoId || !puedeAdministrarPermisosDelGrupo(alcance.actor, grupoId)))
      )
        return []
      return core.bd
        .select({
          id: participaciones.id,
          grupoId: participaciones.grupoId,
          retiradoEn: participaciones.retiradoEn,
          permisoFirmado: exists(
            core.bd
              .select({ id: permisos.id })
              .from(permisos)
              .where(
                and(
                  eq(permisos.participacionId, participaciones.id),
                  eq(permisos.estado, 'firmado'),
                ),
              ),
          ).mapWith(Boolean),
        })
        .from(participaciones)
        .where(
          and(
            eq(participaciones.eventoId, eventoId),
            grupoId ? eq(participaciones.grupoId, grupoId) : undefined,
          ),
        )
        .all()
    },
  }
}
