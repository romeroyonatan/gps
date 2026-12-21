import { chmodSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { aplicarMigraciones, ordenarModulos } from '@gps/core'
import { aFechaDeCalendario, esFechaDeCalendario } from '@gps/core/fechas'
import { sql } from 'drizzle-orm'
import { crearAlmacenamientoEnMemoria } from '../src/almacenamiento'
import { crearBd } from '../src/bd'
import { crearConversorDeImagenes } from '../src/conversor'
import { crearCore } from '../src/core'
import { modulos } from '../src/modules'
import { crearSellador } from '../src/sellador'
import { convertir, ErrorDeImportacion, identificar, leerEstructura, leerMiembros } from './brujula'

type Miembro = Exclude<ReturnType<typeof convertir>, string>

async function leerTexto(ruta: string) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await Bun.file(ruta).arrayBuffer())
  } catch {
    throw new ErrorDeImportacion(`No se pudo leer como UTF-8: ${ruta}.`)
  }
}

export async function importarBrujula(origen: string, corte: string, salida?: string) {
  if (!esFechaDeCalendario(corte) || corte > aFechaDeCalendario(new Date())) {
    throw new ErrorDeImportacion('Indicá la fecha del backup (AAAA-MM-DD), no posterior a hoy.')
  }
  const { distritos, grupos } = leerEstructura(await leerTexto(join(origen, 'estructura.txt')))
  const archivos = readdirSync(origen, { withFileTypes: true })
    .filter((f) => f.isFile() && /\.csv$/i.test(f.name))
    .map((f) => f.name)
    .sort()
  if (archivos.length === 0) throw new ErrorDeImportacion('El backup no contiene CSV.')

  const fuentes = []
  const gruposConCsv = new Set<number>()
  const documentos = new Map<string, { identidad: string; conflicto: boolean; vigentes: number }>()
  for (const archivo of archivos) {
    const grupo = Number(archivo.match(/^([1-9]\d*)\s/)?.[1])
    if (grupos.has(grupo)) {
      if (gruposConCsv.has(grupo))
        throw new ErrorDeImportacion(`Más de un CSV para el grupo ${grupo}.`)
      gruposConCsv.add(grupo)
    }
    const filas = leerMiembros(await leerTexto(join(origen, archivo)), archivo)
    fuentes.push({ archivo, grupo, filas })
    if (/^Testing\s/i.test(archivo)) continue
    for (const fila of filas) {
      const { clave, identidad } = identificar(fila)
      if (!clave) continue
      const documento = documentos.get(clave) ?? { identidad, conflicto: false, vigentes: 0 }
      documento.conflicto ||= documento.identidad !== identidad
      if (fila.Estado === 'Alta' || fila.Estado === 'En Licencia') documento.vigentes++
      documentos.set(clave, documento)
    }
  }
  if (gruposConCsv.size === 0)
    throw new ErrorDeImportacion('Ningún CSV corresponde a los grupos del directorio.')

  const ingresos = new Map<
    number,
    (Miembro & { referencia: { registro: number; personaId?: string } })[]
  >()
  const estados = new Map<string, number>()
  let sinTelefono = 0
  let filasLeidas = 0
  const fuentesDelReporte = fuentes.map(({ archivo, grupo, filas }) => {
    const conteo = new Map<string, number>()
    const paraRevisar: { registro: number; motivo: string }[] = []
    const incorporadas: { registro: number; personaId?: string }[] = []
    for (const [i, fila] of filas.entries()) {
      const registro = i + 2
      const { clave } = identificar(fila)
      const documento = clave ? documentos.get(clave) : undefined
      let resultado: string | Miembro
      if (fila.Estado === 'Baja') resultado = 'baja_sin_fecha_de_egreso'
      else if (!grupos.has(grupo)) resultado = 'grupo_sin_destino'
      else if (fila.Estado === 'En Licencia') resultado = 'en_licencia'
      else if (fila.Estado !== 'Alta') resultado = 'estado_no_admitido'
      else if (documento && (documento.conflicto || documento.vigentes > 1))
        resultado = 'documento_en_conflicto'
      else resultado = convertir(fila, corte)

      const motivo = typeof resultado === 'string' ? resultado : 'importable'
      conteo.set(motivo, (conteo.get(motivo) ?? 0) + 1)
      estados.set(motivo, (estados.get(motivo) ?? 0) + 1)
      if (typeof resultado === 'string') {
        if (motivo !== 'baja_sin_fecha_de_egreso') paraRevisar.push({ registro, motivo })
      } else {
        const referencia = { registro }
        incorporadas.push(referencia)
        const lista = ingresos.get(grupo) ?? []
        lista.push({ ...resultado, referencia })
        ingresos.set(grupo, lista)
        if (!resultado.datos.telefonoDeContacto) sinTelefono++
      }
    }
    filasLeidas += filas.length
    return { archivo, conteo: Object.fromEntries(conteo), incorporadas, paraRevisar }
  })
  const resumen = {
    corte,
    distritos: distritos.size,
    grupos: grupos.size,
    unidades: [...ingresos.values()].reduce(
      (suma, lista) =>
        suma +
        new Set(lista.flatMap(({ unidad }) => (unidad ? [`${unidad.rama}:${unidad.sexo}`] : [])))
          .size,
      0,
    ),
    filasLeidas,
    personas: estados.get('importable') ?? 0,
    sinTelefono,
    porResultado: Object.fromEntries(estados),
    gruposSinCsv: [...grupos.keys()].filter((numero) => !gruposConCsv.has(numero)),
  }
  if (!salida) return resumen
  if (resumen.personas === 0)
    throw new ErrorDeImportacion('No hay altas importables. Corré primero en modo simulación.')

  const bd = crearBd(':memory:')
  const ordenados = ordenarModulos(modulos)
  const core = crearCore(
    { version: '0.0.0', entorno: 'prueba', puerto: 0, auth: null },
    ordenados.map((m) => m.name),
    bd,
    crearSellador({ importacion: 'sin-firmas' }, 'importacion'),
    crearAlmacenamientoEnMemoria(),
    crearConversorDeImagenes(),
  )
  aplicarMigraciones(core, ordenados)
  const marca = core.reloj.ahora().getTime()
  // No son altas hechas por un usuario: es una foto inicial, en una sola transacción auditada.
  bd.transaction((tx) => {
    const idsDeDistrito = new Map<number, string>()
    for (const numero of distritos) {
      const id = core.nuevoId('distrito')
      idsDeDistrito.set(numero, id)
      tx.run(sql`INSERT INTO distritos (id, numero, zona, creado_en, actualizado_en)
        VALUES (${id}, ${numero}, ${''}, ${marca}, ${marca})`)
    }
    for (const [numero, grupo] of grupos) {
      const distritoId = idsDeDistrito.get(grupo.distrito)
      if (!distritoId) throw new ErrorDeImportacion(`Distrito desconocido para el grupo ${numero}.`)
      const grupoId = core.nuevoId('grupo')
      tx.run(sql`INSERT INTO grupos (id, numero, nombre, distrito_id, creado_en, actualizado_en)
        VALUES (${grupoId}, ${numero}, ${grupo.nombre}, ${distritoId}, ${marca}, ${marca})`)
      const unidades = new Map<string, string>()
      const lista = ingresos.get(numero) ?? []
      for (const { datos, categoria, unidad, referencia } of lista) {
        let unidadId: string | null = null
        if (unidad) {
          const clave = `${unidad.rama}:${unidad.sexo}`
          unidadId = unidades.get(clave) ?? null
          if (!unidadId) {
            unidadId = core.nuevoId('unidad')
            tx.run(sql`INSERT INTO unidades (id, grupo_id, rama, sexo, nombre, creado_en, actualizado_en)
              VALUES (${unidadId}, ${grupoId}, ${unidad.rama}, ${unidad.sexo}, ${`Importada (${unidad.sexo})`}, ${marca}, ${marca})`)
            unidades.set(clave, unidadId)
          }
        }
        const personaId = core.nuevoId('persona')
        tx.run(sql`INSERT INTO personas (id, tipo_de_documento, numero_de_documento, nombres,
          apellidos, fecha_de_nacimiento, domicilio, telefono_de_contacto, creado_en, actualizado_en)
          VALUES (${personaId}, ${datos.tipoDeDocumento}, ${datos.numeroDeDocumento}, ${datos.nombres},
            ${datos.apellidos}, ${datos.fechaDeNacimiento}, ${datos.domicilio}, ${datos.telefonoDeContacto}, ${marca}, ${marca})`)
        tx.run(sql`INSERT INTO pertenencias (id, persona_id, grupo_id, categoria, unidad_id, desde, creado_en, actualizado_en)
          VALUES (${core.nuevoId('pertenencia')}, ${personaId}, ${grupoId}, ${categoria}, ${unidadId}, ${corte}, ${marca}, ${marca})`)
        referencia.personaId = personaId
      }
      core.auditoria.registrar(
        {
          actorPersonaId: null,
          origenInterno: 'importacion-brujula',
          modulo: 'personas',
          accion: 'importarPadron',
          grupoId,
          entidadTipo: 'grupo',
          entidadId: grupoId,
          resumen: { corte, personas: lista.length, unidades: unidades.size },
        },
        tx,
      )
    }
    core.auditoria.registrar(
      {
        actorPersonaId: null,
        origenInterno: 'importacion-brujula',
        modulo: 'estructura',
        accion: 'importarEstructura',
        resumen: { corte, distritos: distritos.size, grupos: grupos.size },
      },
      tx,
    )
    if (tx.all(sql`PRAGMA foreign_key_check`).length > 0) {
      throw new ErrorDeImportacion('La importación dejó referencias inválidas.')
    }
  })

  const destino = resolve(salida)
  try {
    mkdirSync(destino, { mode: 0o700 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      throw new ErrorDeImportacion(`El destino ya existe: ${destino}. No se sobrescribió nada.`)
    }
    throw error
  }
  try {
    const rutaBd = join(destino, 'gps.db')
    bd.run(sql`VACUUM INTO ${rutaBd}`)
    chmodSync(rutaBd, 0o600)
    writeFileSync(
      join(destino, 'reporte.json'),
      JSON.stringify({ resumen, archivos: fuentesDelReporte }, null, 2),
      {
        flag: 'wx',
        mode: 0o600,
      },
    )
    return { ...resumen, destino }
  } catch (error) {
    rmSync(destino, { recursive: true, force: true })
    throw error
  }
}

if (import.meta.main) {
  const [backup, corte, salida, ...extras] = process.argv.slice(2)
  if (!backup || !corte || extras.length > 0) {
    console.error(
      'Uso: bun run importar-brujula <directorio-backup> <AAAA-MM-DD> [directorio-salida-nuevo]',
    )
    console.error('Sin directorio de salida sólo se muestra el resumen de la simulación.')
    process.exitCode = 1
  } else {
    try {
      console.log(JSON.stringify(await importarBrujula(backup, corte, salida), null, 2))
    } catch (error) {
      // Drizzle puede incluir valores de parámetros (como DNI) en sus errores.
      console.error(
        error instanceof ErrorDeImportacion ? error.message : 'Falló la importación de Brújula.',
      )
      process.exitCode = 1
    }
  }
}
