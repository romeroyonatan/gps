import { expect, test } from 'bun:test'
import { type Alcance, alcanceSinLimites, type RolConAmbito } from '@gps/core'
import { eq } from 'drizzle-orm'
import { permisos } from '../src/servidor/tablas'
import {
  alcanceDelFirmante,
  DISTRITO_ID,
  GRUPO,
  GRUPO_ID,
  montar,
  mundoPorDefecto,
  permisoConGente,
  TROPA,
} from './montar'

const datos = {
  nombre: 'Encuentro',
  lugar: 'La Paz',
  direccion: 'Ruta 9',
  localidad: 'Los Patos',
  provincia: 'Santa Fe',
  telefono: '1234',
  responsableGeneral: 'Ana Vera',
  desde: '1970-03-01',
  hasta: '1970-03-02',
}

function alcance(
  rol: RolConAmbito['rol'],
  tipo: RolConAmbito['ambito']['tipo'],
  id: string | null,
): Alcance {
  return {
    actor: {
      personaId: rol,
      roles: [{ rol, ambito: { tipo, id } }],
      estaElevado: false,
      esAdministradorDesignado: false,
    },
    gruposVisibles: [GRUPO_ID, 'grupo_2'],
    distritosVisibles: [DISTRITO_ID, 'distrito_2'],
    esAdministrador: false,
  }
}

const comisionado = alcance('comisionadoDeDistrito', 'distrito', DISTRITO_ID)
const organizadora = alcance('administracionDiocesana', 'diocesis', null)
const jefatura = alcance('jefeDeGrupo', 'grupo', GRUPO_ID)
const jefaturaAjena = alcance('jefeDeGrupo', 'grupo', 'grupo_2')

function montarDosGrupos() {
  const mundo = mundoPorDefecto()
  mundo.grupos.push({ ...GRUPO, id: 'grupo_2', distritoId: 'distrito_2' })
  return montar({ mundo })
}

test('los eventos se crean y se ven en el ámbito de la convocatoria', async () => {
  const { servicio, eventos } = montarDosGrupos()
  const distrito = await servicio.crearEvento(comisionado, { ...datos, distritoId: DISTRITO_ID })
  const diocesis = await servicio.crearEvento(organizadora, datos)
  expect(await servicio.listarEventos(jefatura)).toEqual([
    { ...distrito, actas: [] },
    { ...diocesis, actas: [] },
  ])
  expect(await servicio.listarEventos(jefaturaAjena)).toEqual([{ ...diocesis, actas: [] }])
  await expect(
    servicio.crearEvento(comisionado, { ...datos, distritoId: 'distrito_2' }),
  ).rejects.toThrow()
  await expect(servicio.crearEvento(comisionado, datos)).rejects.toThrow()
  await expect(
    servicio.registrarAviso(jefaturaAjena, distrito.id, 'grupo_2', true),
  ).rejects.toThrow()
  expect(eventos.map(({ accion }) => accion)).toEqual(['crearEvento', 'crearEvento'])
})

test('el permiso del evento conserva ambos responsables y usa el circuito de firmas y reemplazo', async () => {
  const { servicio } = montarDosGrupos()
  const evento = await servicio.crearEvento(organizadora, { ...datos, recorrido: 'Ruta 9' })
  const aviso = await servicio.registrarAviso(jefatura, evento.id, GRUPO_ID, true)
  if (!aviso) throw new Error('Falta el aviso')
  await expect(servicio.crearPermisoDeEvento(jefaturaAjena, 'grupo_2', aviso.id)).rejects.toThrow()
  const permiso = await servicio.crearPermisoDeEvento(jefatura, GRUPO_ID, aviso.id)
  await expect(servicio.crearPermisoDeEvento(jefatura, GRUPO_ID, aviso.id)).rejects.toThrow()
  await servicio.elegirUnidades(jefatura, permiso.id, [TROPA])
  await servicio.elegirResponsable(jefatura, permiso.id, 'persona_jefe')
  const { permiso: emitido } = await servicio.emitir(jefatura, permiso.id)
  expect(emitido).toMatchObject({
    participacionId: aviso.id,
    responsableGeneral: datos.responsableGeneral,
    responsableId: 'persona_jefe',
    telefono: datos.telefono,
    recorrido: 'Ruta 9',
  })
  expect(await servicio.pdfDelPermiso(jefatura, permiso.id)).toBeInstanceOf(Uint8Array)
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
  expect((await servicio.estadoDeParticipaciones(organizadora, evento.id))[0]?.permisoFirmado).toBe(
    true,
  )
  await servicio.anular(jefatura, permiso.id)
  expect((await servicio.estadoDeParticipaciones(organizadora, evento.id))[0]).toMatchObject({
    retiradoEn: null,
    permisoFirmado: false,
  })
  expect(await servicio.reEmitir(jefatura, permiso.id)).toMatchObject({
    participacionId: aviso.id,
    reemplazaA: permiso.id,
    estado: 'borrador',
  })
})

test('una sola acta común actualiza los permisos sin reescribir su sede original', async () => {
  const { servicio, core } = montarDosGrupos()
  const evento = await servicio.crearEvento(organizadora, datos)
  async function preparar(grupoId: string, actor: Alcance) {
    const aviso = await servicio.registrarAviso(actor, evento.id, grupoId, true)
    if (!aviso) throw new Error('Falta aviso')
    return servicio.crearPermisoDeEvento(actor, grupoId, aviso.id)
  }
  const primero = await preparar(GRUPO_ID, jefatura)
  const otro = await preparar('grupo_2', jefaturaAjena)
  await servicio.elegirUnidades(jefatura, primero.id, [TROPA])
  await servicio.elegirResponsable(jefatura, primero.id, 'persona_jefe')
  const guardar = core.almacenamiento.guardar.bind(core.almacenamiento)
  let actaId: string | undefined
  core.almacenamiento.guardar = async (clave, contenido) => {
    await guardar(clave, contenido)
    if (actaId !== undefined) return
    actaId = ''
    const acta = await servicio.emitirActa(organizadora, 'evento', evento.id, {
      sede: {
        lugar: 'Nueva sede',
        direccion: 'Ruta 10',
        localidad: datos.localidad,
        provincia: datos.provincia,
      },
    })
    actaId = acta.id
  }
  await expect(servicio.emitir(jefatura, primero.id)).rejects.toThrow('El evento cambió')
  expect((await servicio.obtenerPermiso(jefatura, primero.id))?.lugar).toBe(datos.lugar)
  const vigente = await servicio.datosVigentes(jefatura, primero.id)
  expect(vigente.permiso.lugar).toBe('Nueva sede')
  expect((await servicio.datosVigentes(jefaturaAjena, otro.id)).historial[0]?.archivoId).toBe(
    vigente.historial[0]?.archivoId,
  )
  const acta = vigente.historial[0]
  if (!acta) throw new Error('Falta el acta común')
  expect(acta.id).toBe(actaId ?? '')
  expect(await servicio.puedeVerArchivosDe(acta.id, jefatura, acta.archivoId)).toBe(true)
  expect(await servicio.puedeVerArchivosDe(acta.id, jefatura, 'otro_archivo')).toBe(false)
  expect(await servicio.obtenerPermiso(organizadora, primero.id)).toBeNull()
  expect(await servicio.puedeVerArchivosDe(primero.id, organizadora)).toBe(false)
  expect((await servicio.emitir(jefatura, primero.id)).permiso.lugar).toBe('Nueva sede')
})

test('retirar el aviso no modifica el permiso y volver a avisar conserva la participación', async () => {
  const { servicio, bd, eventos } = montarDosGrupos()
  const evento = await servicio.crearEvento(organizadora, datos)
  const aviso = await servicio.registrarAviso(jefatura, evento.id, GRUPO_ID, true)
  if (!aviso) throw new Error('Falta el aviso')
  expect(await servicio.registrarAviso(jefatura, evento.id, GRUPO_ID, true)).toEqual(aviso)
  expect(await servicio.estadoDeParticipaciones(organizadora, evento.id)).toEqual([
    { id: aviso.id, grupoId: GRUPO_ID, retiradoEn: null, permisoFirmado: false },
  ])
  const permiso = await permisoConGente(servicio)
  bd.update(permisos)
    .set({ participacionId: aviso.id, estado: 'firmado' })
    .where(eq(permisos.id, permiso.id))
    .run()
  const retirado = await servicio.registrarAviso(jefatura, evento.id, GRUPO_ID, false)
  if (!retirado?.retiradoEn) throw new Error('El aviso no quedó retirado')
  expect(await servicio.estadoDeParticipaciones(organizadora, evento.id)).toEqual([
    { id: aviso.id, grupoId: GRUPO_ID, retiradoEn: retirado.retiradoEn, permisoFirmado: true },
  ])
  expect((await servicio.obtenerPermiso(alcanceSinLimites(), permiso.id))?.estado).toBe('firmado')
  expect(await servicio.estadoDeParticipaciones(jefaturaAjena, evento.id, GRUPO_ID)).toEqual([])
  expect(await servicio.estadoDeParticipaciones(jefatura, evento.id)).toEqual([])
  expect(await servicio.registrarAviso(jefatura, evento.id, GRUPO_ID, true)).toMatchObject({
    id: aviso.id,
    retiradoEn: null,
  })
  expect(
    eventos
      .filter(({ accion }) => accion === 'registrarAviso')
      .map(({ cambios }) => cambios?.[0]?.nuevo),
  ).toEqual([true, false, true])
})
