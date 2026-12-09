import { expect, test } from 'bun:test'
import { crearRegistradorDeLecturas } from '../src/lecturas'

const datos = {
  actorPersonaId: 'persona-1',
  modulo: 'personas',
  accion: 'persona.consultar',
  entidadTipo: 'persona',
  entidadId: 'persona-2',
}

test('agrupa la misma lectura por diez minutos usando el reloj inyectado', () => {
  let ahora = new Date(0)
  const eventos: unknown[] = []
  const registrar = crearRegistradorDeLecturas({
    reloj: { ahora: () => ahora },
    auditoria: {
      registrar(evento) {
        eventos.push(evento)
        return 'evento'
      },
    },
  })

  registrar(datos)
  registrar(datos)
  expect(eventos).toHaveLength(1)

  ahora = new Date(11 * 60 * 1000)
  registrar(datos)
  expect(eventos).toHaveLength(2)
})

test('un registro fallido se propaga y no se memoriza', () => {
  let intentos = 0
  const registrar = crearRegistradorDeLecturas({
    reloj: { ahora: () => new Date(0) },
    auditoria: {
      registrar: () => {
        intentos++
        if (intentos === 1) throw new Error('falló auditoría')
        return 'evento'
      },
    },
  })

  expect(() => registrar(datos)).toThrow('falló auditoría')
  expect(() => registrar(datos)).not.toThrow()
  expect(intentos).toBe(2)
})
