import { aFechaDeCalendario, esFechaDeCalendario } from '@gps/core/fechas'
import type { Unidad } from '@gps/estructura/dominio'
import { ambitoDelCargo, nombreDelCargo, type TipoDeCargo } from './cargos'
import { normalizarNumero } from './documentos'
import { calcularEdad, type DatosDePersona } from './modelos'
import type { DatosDeIngreso } from './vinculos'

/** Un problema de validacion, atado a su campo. Por campo y no una lista de
 *  strings sueltos porque el formulario tiene que marcar el input que falla: un
 *  cartel generico arriba obliga a leer y adivinar cual era.
 *
 *  Los enums garantizan que la categoría exista, no que el cambio sea válido. */
export interface Problema {
  readonly campo:
    | 'numeroDeDocumento'
    | 'nombres'
    | 'apellidos'
    | 'fechaDeNacimiento'
    | 'domicilio'
    | 'telefonoDeContacto'
    | 'pertenencia'
    | 'categoria'
    | 'unidad'
    | 'desde'
    | 'cargos'
  readonly mensaje: string
}

/** Nadie vivo tiene mas. Es un tope contra el dedazo -escribir 1025 en vez de
 *  2025-, no una afirmacion biologica. */
const MAXIMA_EDAD = 120

const FORMATO = {
  dni: { expresion: /^\d{7,8}$/, esperado: 'Un DNI tiene 7 u 8 dígitos.' },
  pasaporte: {
    expresion: /^[A-Z0-9]{5,15}$/,
    esperado: 'Un pasaporte tiene entre 5 y 15 caracteres alfanuméricos.',
  },
} as const

export function validarDocumento(
  tipo: DatosDePersona['tipoDeDocumento'],
  numero: string,
): Problema | null {
  const normalizado = normalizarNumero(numero)
  if (!normalizado) {
    return { campo: 'numeroDeDocumento', mensaje: 'El número de documento no puede estar vacío.' }
  }
  const formato = FORMATO[tipo]
  return formato.expresion.test(normalizado)
    ? null
    : { campo: 'numeroDeDocumento', mensaje: formato.esperado }
}

/** Las reglas que tiene que cumplir el alta de una persona. Devuelve la lista de
 *  problemas, vacia si esta todo bien. Acumula: no corta en el primero.
 *
 *  Es pura y vive en /dominio porque corre en los dos lados. El formulario la
 *  usa antes de enviar, y eso es la experiencia de uso; el servicio la usa antes
 *  de guardar, y eso es la garantia. No hay dos implementaciones que se puedan
 *  desincronizar, que es el pago de que /dominio sea isomorfo.
 *
 *  `hoy` entra por parametro: la funcion no consulta el reloj. */
export function validarPersona(datos: DatosDePersona, hoy: Date): readonly Problema[] {
  const problemas: Problema[] = []

  if (!datos.nombres.trim()) {
    problemas.push({ campo: 'nombres', mensaje: 'Los nombres no pueden estar vacíos.' })
  }
  if (!datos.apellidos.trim()) {
    problemas.push({ campo: 'apellidos', mensaje: 'Los apellidos no pueden estar vacíos.' })
  }
  if (!datos.domicilio.trim()) {
    problemas.push({ campo: 'domicilio', mensaje: 'El domicilio no puede estar vacío.' })
  }
  if (!datos.telefonoDeContacto.trim()) {
    problemas.push({
      campo: 'telefonoDeContacto',
      mensaje: 'El teléfono de contacto no puede estar vacío.',
    })
  }

  const problemaDeDocumento = validarDocumento(datos.tipoDeDocumento, datos.numeroDeDocumento)
  if (problemaDeDocumento) problemas.push(problemaDeDocumento)

  if (!esFechaDeCalendario(datos.fechaDeNacimiento)) {
    problemas.push({
      campo: 'fechaDeNacimiento',
      mensaje: 'La fecha de nacimiento tiene que ser una fecha real, con formato aaaa-mm-dd.',
    })
  } else {
    const edad = calcularEdad(datos.fechaDeNacimiento, hoy)
    if (edad < 0) {
      problemas.push({
        campo: 'fechaDeNacimiento',
        mensaje: 'La fecha de nacimiento no puede ser futura.',
      })
    } else if (edad > MAXIMA_EDAD) {
      problemas.push({
        campo: 'fechaDeNacimiento',
        mensaje: `La fecha de nacimiento es de hace más de ${MAXIMA_EDAD} años.`,
      })
    }
  }

  return problemas
}

export function validarUnidadDeLaCategoria(
  ingreso: Pick<DatosDeIngreso, 'categoria' | 'unidadId'>,
  unidadesAbiertas: readonly Pick<Unidad, 'id'>[],
): readonly Problema[] {
  const esAdherente = ingreso.categoria === 'adherente'
  if (ingreso.unidadId === null) {
    return esAdherente ? [] : [{ campo: 'unidad', mensaje: 'Elegí la unidad a la que pertenece.' }]
  }
  if (esAdherente) {
    return [{ campo: 'unidad', mensaje: 'Un adherente no pertenece a ninguna unidad.' }]
  }
  return unidadesAbiertas.some((unidad) => unidad.id === ingreso.unidadId)
    ? []
    : [{ campo: 'unidad', mensaje: 'El grupo no tiene abierta esa unidad.' }]
}

/** Las reglas que tiene que cumplir el ingreso de una persona a un grupo.
 *  Devuelve la lista de problemas, vacia si esta todo bien. Acumula: no corta
 *  en el primero.
 *
 *  `unidadesAbiertas` entra por parametro y no se consulta: del lado del
 *  servidor sale de estructura.obtenerGrupo(grupoId), y del lado del formulario
 *  del arbol que la pantalla ya tiene. Es lo que hace que la regla corra en los
 *  dos lados con una sola implementacion, igual que validarPersona.
 *
 *  Que la unidad este en esa lista es a la vez "existe", "esta abierta" y "es
 *  de este grupo": las tres salen de que obtenerGrupo devuelve solo las
 *  abiertas del grupo, asi que no hacen falta tres reglas.
 *
 *  Lo que no valida, a proposito, es si la persona "corresponde" a esa unidad:
 *  a quien se pone en la tropa femenina y a quien en la masculina lo deciden
 *  los dirigentes, y Persona ni siquiera guarda sexo. */
export function validarIngreso(
  ingreso: DatosDeIngreso,
  unidadesAbiertas: readonly Pick<Unidad, 'id'>[],
  hoy: Date,
): readonly Problema[] {
  const problemas = [...validarUnidadDeLaCategoria(ingreso, unidadesAbiertas)]

  if (!esFechaDeCalendario(ingreso.desde)) {
    problemas.push({
      campo: 'desde',
      mensaje: 'La fecha de ingreso tiene que ser una fecha real, con formato aaaa-mm-dd.',
    })
  } else if (ingreso.desde > aFechaDeCalendario(hoy)) {
    problemas.push({ campo: 'desde', mensaje: 'La fecha de ingreso no puede ser futura.' })
  }

  const vistos = new Set<TipoDeCargo>()
  for (const cargo of ingreso.cargos) {
    const nombre = nombreDelCargo(cargo.cargo)
    // El alta carga cargos del grupo al que ingresa: son los unicos cuyo ambito
    // es ese grupo. Uno de distrito o de diocesis se guardaria con el grupo
    // como ambito, que es un cargo que no existe.
    if (ambitoDelCargo(cargo.cargo) !== 'grupo') {
      problemas.push({ campo: 'cargos', mensaje: `${nombre} no es un cargo del grupo.` })
    }
    if (vistos.has(cargo.cargo)) {
      problemas.push({ campo: 'cargos', mensaje: `${nombre} está cargado dos veces.` })
    }
    vistos.add(cargo.cargo)

    if (cargo.hasta === null) continue
    if (!esFechaDeCalendario(cargo.hasta)) {
      problemas.push({
        campo: 'cargos',
        mensaje: `La fecha de fin de ${nombre} tiene que ser una fecha real, con formato aaaa-mm-dd.`,
      })
    } else if (cargo.hasta <= ingreso.desde) {
      // No se exige que este en el futuro: cargar un mandato ya vencido es
      // valido, es historial.
      problemas.push({ campo: 'cargos', mensaje: `${nombre} no puede terminar antes de empezar.` })
    }
  }

  return problemas
}
