import { expect, test } from 'bun:test'
import { alcanceSinLimites } from '@gps/core'
import { alcanceDelFirmante, montar, permisoConGente, persona, TROPA } from './montar'

test('las actas conservan el permiso firmado y la reemisión copia la nómina vigente', async () => {
  const { servicio, mundo, eventos } = montar()
  const alcance = alcanceSinLimites()
  const permiso = await permisoConGente(servicio)
  await servicio.emitir(alcance, permiso.id)
  for (const cargo of ['jefeDeGrupo', 'director', 'comisionadoDeDistrito'] as const) {
    await servicio.firmarEnApp(alcanceDelFirmante(cargo), permiso.id, cargo, {
      trazos: [
        [
          [0.2, 0.2],
          [0.6, 0.6],
        ],
      ],
    })
  }
  const firmado = await servicio.pdfDelPermiso(alcance, permiso.id)
  const original = await servicio.listarParticipantesEmitidos(alcance, permiso.id)
  mundo.miembros.push({
    persona: persona('persona_nueva1', 'Ortiz'),
    unidadId: TROPA,
    categoria: 'beneficiario',
  })
  mundo.miembros.push({
    persona: persona('persona_nueva2', 'Díaz'),
    unidadId: TROPA,
    categoria: 'beneficiario',
  })
  const acta = await servicio.emitirActa(alcance, 'permiso', permiso.id, {
    personaIds: ['persona_nueva1'],
    recorrido: 'Ruta 9',
  })
  expect(acta.cambio.recorrido).toEqual({ anterior: null, nuevo: 'Ruta 9' })
  expect(await servicio.puedeVerArchivosDe(acta.id, alcance, acta.archivoId)).toBe(true)
  const otroGrupo = { ...alcance, esAdministrador: false, gruposVisibles: ['otro'] }
  expect(await servicio.puedeVerArchivosDe(acta.id, otroGrupo, acta.archivoId)).toBe(false)
  await expect(servicio.adjuntar(alcance, permiso.id, acta.archivoId)).rejects.toThrow()
  await expect(
    servicio.emitirActa(alcance, 'permiso', permiso.id, { personaIds: ['persona_nueva1'] }),
  ).rejects.toThrow()
  await expect(
    servicio.emitirActa(alcance, 'permiso', permiso.id, { personaIds: ['persona_lobato'] }),
  ).rejects.toThrow()
  await servicio.emitirActa(alcance, 'permiso', permiso.id, { personaIds: ['persona_nueva2'] })
  const vigente = await servicio.listarNominaVigente(alcance, permiso.id)
  expect(vigente.map(({ personaId }) => personaId)).toEqual([
    ...original.map(({ personaId }) => personaId),
    'persona_nueva1',
    'persona_nueva2',
  ])
  expect(await servicio.listarParticipantesEmitidos(alcance, permiso.id)).toEqual(original)
  expect(await servicio.pdfDelPermiso(alcance, permiso.id)).toEqual(firmado)
  expect(eventos.filter(({ accion }) => accion === 'emitirActa')).toHaveLength(2)
  await servicio.anular(alcance, permiso.id)
  const nuevo = await servicio.reEmitir(alcance, permiso.id)
  const elegidos = await servicio.listarParticipantes(alcance, nuevo.id)
  expect(elegidos.map(({ personaId }) => personaId).sort()).toEqual(
    vigente.map(({ personaId }) => personaId).sort(),
  )
  expect(await servicio.listarNominaVigente(alcance, permiso.id)).toEqual(vigente)
})
