import { esFechaDeCalendario } from '@gps/core/fechas'
import type { Rama, SexoDeUnidad } from '@gps/estructura/dominio'
import {
  type Categoria,
  type DatosDePersona,
  normalizarNumero,
  validarPersona,
} from '@gps/personas/dominio'

export class ErrorDeImportacion extends Error {}

export function leerCsv(texto: string, archivo: string): string[][] {
  const campo = /"((?:[^"]|"")*)"|([^",\r\n]*)/y
  const filas: string[][] = []
  let fila: string[] = []
  let cursor = 0
  while (cursor < texto.length || fila.length > 0) {
    campo.lastIndex = cursor
    const valor = campo.exec(texto)
    if (!valor)
      throw new ErrorDeImportacion(`CSV inválido: ${archivo}, registro ${filas.length + 1}.`)
    fila.push(valor[1]?.replaceAll('""', '"') ?? valor[2] ?? '')
    cursor = campo.lastIndex
    const separador = texto[cursor]
    if (separador === ',') {
      cursor++
      continue
    }
    if (separador === '\r' && texto[cursor + 1] === '\n') cursor++
    else if (separador !== '\r' && separador !== '\n' && separador !== undefined) {
      throw new ErrorDeImportacion(`CSV inválido: ${archivo}, registro ${filas.length + 1}.`)
    }
    filas.push(fila)
    fila = []
    cursor++
  }
  return filas
}

export function leerEstructura(texto: string) {
  const distritos = new Set<number>()
  const grupos = new Map<number, { nombre: string; distrito: number }>()
  let distrito: number | undefined
  // shortcut: el texto plano no conserva niveles; este corte sólo admite el bloque de distritos
  // verificado de este formato. Si cambia el orden del export, usar un árbol con niveles explícitos.
  for (const linea of texto.split(/\r?\n/)) {
    if (/^\((?:Testing|901)\)|^\(E\/F\) Grupos Inactivos$/i.test(linea.trim())) break
    const entrada = /^\((Dto\s+)?([1-9]\d*)\)\s+(.+)$/.exec(linea.trim())
    if (!entrada) continue
    const numero = Number(entrada[2])
    if (!Number.isSafeInteger(numero))
      throw new ErrorDeImportacion('Número inválido en estructura.txt.')
    if (entrada[1]) {
      if (distritos.has(numero)) throw new ErrorDeImportacion(`Distrito repetido: ${numero}.`)
      distrito = numero
      distritos.add(numero)
    } else if (distrito !== undefined && entrada[3]) {
      if (grupos.has(numero)) throw new ErrorDeImportacion(`Grupo repetido: ${numero}.`)
      grupos.set(numero, { nombre: entrada[3].replace(/\s+/g, ' '), distrito })
    }
  }
  if (grupos.size === 0)
    throw new ErrorDeImportacion('No hay grupos numerados bajo un distrito en estructura.txt.')
  return { distritos, grupos }
}

const COLUMNAS = [
  'Tipo de Documento',
  'Documento',
  'Apellido',
  'Otros Apellidos',
  'Primer Nombre',
  'Otros Nombres',
  'Fecha de Nacimiento',
  'Telefono Personal',
  'Telefono celular',
  'Ciudad',
  'Provincia',
  'Direccion',
  'Dirección (Linea 2)',
  'Altura',
  'Departamento',
  'Tipo De Miembro',
  'Estado',
  'Rama',
  'Unidad',
] as const

type Campos = Record<(typeof COLUMNAS)[number], string>

export function leerMiembros(texto: string, archivo: string): Campos[] {
  const [encabezado, ...filas] = leerCsv(texto, archivo)
  const indices = COLUMNAS.map((nombre) => encabezado?.indexOf(nombre) ?? -1)
  if (!encabezado || indices.includes(-1) || new Set(encabezado).size !== encabezado.length) {
    throw new ErrorDeImportacion(`Encabezado incompatible: ${archivo}.`)
  }
  return filas.map((fila, i) => {
    if (fila.length !== encabezado.length) {
      throw new ErrorDeImportacion(`Cantidad de columnas inválida: ${archivo}, registro ${i + 2}.`)
    }
    return Object.fromEntries(
      COLUMNAS.map((c, j) => [c, fila[indices[j] ?? -1]?.trim() ?? '']),
    ) as Campos
  })
}

const TIPOS = new Map<string, DatosDePersona['tipoDeDocumento']>([
  ['Documento Nacional de Identidad', 'dni'],
  ['Pasaporte', 'pasaporte'],
])
const CATEGORIAS = new Map<string, Categoria>([
  ['Activo', 'activo'],
  ['Beneficiario', 'beneficiario'],
  ['Adherente', 'adherente'],
  ['Adherente menor', 'adherente'],
  ['Director', 'adherente'],
  ['Capellan', 'adherente'],
])
const RAMAS = new Map<string, Rama>([
  ['Castor', 'castores'],
  ['Lobato', 'lobatos'],
  ['Scout', 'scouts'],
  ['Raider', 'raiders'],
  ['Rover', 'rovers'],
  ['Adulto', 'adultos'],
])
const SEXOS = new Map<string, SexoDeUnidad>([
  ['Masculina', 'masculina'],
  ['Femenina', 'femenina'],
  ['Mixta', 'mixta'],
])

function juntar(partes: string[], separador = ' '): string {
  return partes.filter(Boolean).join(separador).normalize('NFC').replace(/\s+/g, ' ')
}

export function identificar(fila: Campos) {
  const tipo = TIPOS.get(fila['Tipo de Documento'])
  const numero = normalizarNumero(fila.Documento)
  const nombres = juntar([fila['Primer Nombre'], fila['Otros Nombres']])
  const apellidos = juntar([fila.Apellido, fila['Otros Apellidos']])
  const nacimiento =
    fila['Fecha de Nacimiento'].match(/^(\d{4}-\d{2}-\d{2})(?: \d{2}:\d{2}:\d{2})?$/)?.[1] ?? ''
  return {
    tipo,
    numero,
    nombres,
    apellidos,
    nacimiento,
    clave: tipo && numero ? `${tipo}:${numero}` : null,
    identidad: JSON.stringify([nombres.toLowerCase(), apellidos.toLowerCase(), nacimiento]),
  }
}

export function convertir(fila: Campos, corte: string) {
  const { tipo, numero, nombres, apellidos, nacimiento } = identificar(fila)
  if (!tipo) return 'tipo_de_documento_no_admitido'
  const categoria = CATEGORIAS.get(fila['Tipo De Miembro'])
  if (!categoria) return 'categoria_no_admitida'
  const rama = RAMAS.get(fila.Rama)
  const sexo = SEXOS.get(fila.Unidad)
  const unidad = categoria === 'adherente' ? null : rama && sexo ? { rama, sexo } : undefined
  if (unidad === undefined) return 'unidad_no_determinada'
  const datos: DatosDePersona = {
    tipoDeDocumento: tipo,
    numeroDeDocumento: numero,
    nombres,
    apellidos,
    fechaDeNacimiento: nacimiento,
    domicilio: juntar(
      [
        juntar([fila.Direccion, fila.Altura]),
        fila['Dirección (Linea 2)'],
        fila.Departamento,
        fila.Ciudad,
        fila.Provincia,
      ],
      ', ',
    ),
    telefonoDeContacto: fila['Telefono celular'] || fila['Telefono Personal'],
  }
  if (!esFechaDeCalendario(nacimiento) || nacimiento > corte) return 'fecha_de_nacimiento_invalida'
  // El esquema admite contactos vacíos de padrones anteriores. No inventamos los que faltan.
  const problemas = validarPersona(datos, new Date(`${corte}T12:00:00-03:00`)).filter(
    ({ campo }) => campo !== 'domicilio' && campo !== 'telefonoDeContacto',
  )
  if (problemas.length > 0) return `dato_invalido:${problemas.map((p) => p.campo).join(',')}`
  return { datos, categoria, unidad }
}
