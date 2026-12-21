import { periodoDe } from '@gps/afiliacion/dominio'
import type { TipoDeMovimiento } from './modelos'

/** Una fila de "Cobranza por distrito". `deuda` es `facturado - cobrado` del
 *  período, que no es el saldo de la cuenta: el saldo arrastra los períodos
 *  anteriores y esto responde "cómo venimos con la temporada". */
export interface CobranzaDelDistrito {
  readonly distritoId: string
  readonly numero: number
  readonly zona: string
  readonly grupos: number
  readonly declararon: number
  readonly facturado: number
  readonly cobrado: number
  readonly deuda: number
}

/** El pie de la tabla, y también lo que se compara entre dos períodos. */
export interface TotalesDelPeriodo {
  readonly periodo: number
  readonly distritos: number
  readonly grupos: number
  readonly declararon: number
  readonly personasCobradas: number
  readonly facturado: number
  readonly cobrado: number
  readonly deuda: number
}

export interface ReporteDeCobranza {
  readonly periodo: number
  readonly porDistrito: readonly CobranzaDelDistrito[]
  readonly totales: TotalesDelPeriodo
  /** El mismo cierre del período anterior, para la tabla de evolución. */
  readonly anterior: TotalesDelPeriodo
}

/** Lo que el reporte necesita de cada módulo, y nada más: así la función se
 *  prueba con literales y no con una base. */
export interface DatosDelReporte {
  readonly distritos: readonly {
    readonly id: string
    readonly numero: number
    readonly zona: string
  }[]
  readonly historialDeDistritosDeGrupos: readonly {
    readonly grupoId: string
    readonly distritoId: string
    readonly desde: string
    readonly hasta: string | null
  }[]
  readonly declaraciones: readonly {
    readonly grupoId: string
    readonly fecha: string
    readonly periodo: number
  }[]
  readonly movimientos: readonly {
    readonly grupoId: string
    readonly tipo: TipoDeMovimiento
    readonly importe: number
    readonly periodo: number | null
    readonly cantidad: number | null
    readonly fecha: string
  }[]
}

/** Lo facturado del período sale del cargo, que sí lleva `periodo`. Lo cobrado
 *  no puede salir de ahí: un pago se asienta contra la cuenta del grupo y no
 *  contra un período —la tabla lo obliga, `periodo IS NULL` para los pagos—,
 *  así que cuenta en el período en que cae su fecha. Es lo que el tesorero
 *  entiende por "cuánto entró esta temporada" y lo que cierra contra el
 *  extracto; la contra es que un grupo que paga tarde la deuda del año pasado
 *  suma acá. Por eso `deuda` del período no es el saldo de la cuenta, y la
 *  pantalla de Deuda sigue siendo la que manda para ir a cobrar. */
function esCobranzaDelPeriodo(
  movimiento: DatosDelReporte['movimientos'][number],
  periodo: number,
): boolean {
  return (
    (movimiento.tipo === 'pago' || movimiento.tipo === 'anulacion_pago') &&
    periodoDe(movimiento.fecha) === periodo
  )
}

/** Un acumulador por distrito mientras se recorre; se congela al final. */
interface Acumulado {
  declararon: number
  personasCobradas: number
  facturado: number
  cobrado: number
}

export function armarReporteDeCobranza(periodo: number, datos: DatosDelReporte): ReporteDeCobranza {
  const tramosPorGrupo = new Map<string, (typeof datos.historialDeDistritosDeGrupos)[number][]>()
  for (const tramo of datos.historialDeDistritosDeGrupos) {
    const tramos = tramosPorGrupo.get(tramo.grupoId) ?? []
    tramos.push(tramo)
    tramosPorGrupo.set(tramo.grupoId, tramos)
  }
  const distritoEnFecha = (grupoId: string, fecha: string): string | undefined =>
    tramosPorGrupo
      .get(grupoId)
      ?.find((tramo) => tramo.desde <= fecha && (tramo.hasta === null || tramo.hasta >= fecha))
      ?.distritoId

  const vacio = (): Acumulado => ({
    declararon: 0,
    personasCobradas: 0,
    facturado: 0,
    cobrado: 0,
  })
  const porDistrito = new Map(datos.distritos.map((distrito) => [distrito.id, vacio()]))
  const anterior = vacio()
  const declararonAntes = new Set<string>()
  const declararonPorDistrito = new Map(
    datos.distritos.map((distrito) => [distrito.id, new Set<string>()]),
  )
  const gruposPorDistrito = new Map(
    datos.distritos.map((distrito) => [distrito.id, new Set<string>()]),
  )
  const gruposDelPeriodo = new Set<string>()
  const gruposDelPeriodoAnterior = new Set<string>()

  const acumulado = (grupoId: string, fecha: string): Acumulado | undefined => {
    const distritoId = distritoEnFecha(grupoId, fecha)
    return distritoId === undefined ? undefined : porDistrito.get(distritoId)
  }

  // Un tramo cuenta en todos los períodos que toca. Si el grupo se muda, puede
  // contar en dos filas; el pie de la diócesis deduplica por id.
  for (const tramo of datos.historialDeDistritosDeGrupos) {
    const primerPeriodo = periodoDe(tramo.desde)
    const ultimoPeriodo = tramo.hasta === null ? Number.POSITIVE_INFINITY : periodoDe(tramo.hasta)
    if (primerPeriodo <= periodo && ultimoPeriodo >= periodo) {
      gruposDelPeriodo.add(tramo.grupoId)
      gruposPorDistrito.get(tramo.distritoId)?.add(tramo.grupoId)
    }
    if (primerPeriodo <= periodo - 1 && ultimoPeriodo >= periodo - 1) {
      gruposDelPeriodoAnterior.add(tramo.grupoId)
    }
  }

  // La declaración se atribuye por su fecha, no por el distrito actual del grupo.
  for (const declaracion of datos.declaraciones) {
    const distritoId = distritoEnFecha(declaracion.grupoId, declaracion.fecha)
    if (!distritoId || !porDistrito.has(distritoId)) continue
    if (declaracion.periodo === periodo) {
      declararonPorDistrito.get(distritoId)?.add(declaracion.grupoId)
    }
    if (declaracion.periodo === periodo - 1) declararonAntes.add(declaracion.grupoId)
  }
  for (const [distritoId, grupos] of declararonPorDistrito) {
    const donde = porDistrito.get(distritoId)
    if (donde) donde.declararon = grupos.size
  }

  for (const movimiento of datos.movimientos) {
    const donde = acumulado(movimiento.grupoId, movimiento.fecha)
    const esCargo = movimiento.tipo === 'cargo_afiliacion'

    if (esCargo && movimiento.periodo === periodo) {
      if (donde) {
        donde.facturado += movimiento.importe
        donde.personasCobradas += movimiento.cantidad ?? 0
      }
    } else if (esCargo && movimiento.periodo === periodo - 1 && donde) {
      anterior.facturado += movimiento.importe
      anterior.personasCobradas += movimiento.cantidad ?? 0
    }

    // El pago se guarda en negativo y la anulación en positivo: invertir el
    // signo deja "lo que entró" en positivo, con las anulaciones restando.
    if (esCobranzaDelPeriodo(movimiento, periodo)) {
      if (donde) donde.cobrado -= movimiento.importe
    } else if (esCobranzaDelPeriodo(movimiento, periodo - 1) && donde) {
      anterior.cobrado -= movimiento.importe
    }
  }

  const filas = datos.distritos
    .map((distrito) => {
      const suma = porDistrito.get(distrito.id) ?? vacio()
      return {
        distritoId: distrito.id,
        numero: distrito.numero,
        zona: distrito.zona,
        grupos: gruposPorDistrito.get(distrito.id)?.size ?? 0,
        declararon: suma.declararon,
        facturado: suma.facturado,
        cobrado: suma.cobrado,
        deuda: suma.facturado - suma.cobrado,
      }
    })
    .sort((una, otra) => una.numero - otra.numero)

  const sumar = (saca: (fila: CobranzaDelDistrito) => number) =>
    filas.reduce((total, fila) => total + saca(fila), 0)
  const facturado = sumar((fila) => fila.facturado)
  const cobrado = sumar((fila) => fila.cobrado)

  return {
    periodo,
    porDistrito: filas,
    totales: {
      periodo,
      distritos: filas.length,
      grupos: gruposDelPeriodo.size,
      declararon: sumar((fila) => fila.declararon),
      personasCobradas: [...porDistrito.values()].reduce(
        (total, suma) => total + suma.personasCobradas,
        0,
      ),
      facturado,
      cobrado,
      deuda: facturado - cobrado,
    },
    anterior: {
      periodo: periodo - 1,
      // Se reconstruyen los grupos, pero la tabla conserva los distritos actuales.
      distritos: filas.length,
      grupos: gruposDelPeriodoAnterior.size,
      declararon: declararonAntes.size,
      personasCobradas: anterior.personasCobradas,
      facturado: anterior.facturado,
      cobrado: anterior.cobrado,
      deuda: anterior.facturado - anterior.cobrado,
    },
  }
}

/** Los períodos que se pueden mirar en el reporte: el corriente y todos los
 *  que tienen cuota definida, del más nuevo al más viejo.
 *
 *  No es un rango fijo desde el almanaque: la asociación lleva treinta años y
 *  ofrecer los treinta -o inventar cuántos atrás mostrar- es igual de malo.
 *  Un período sin cuota no tiene cargos, así que su reporte sería todo ceros;
 *  el corriente se suma aunque todavía no tenga cuota porque es el que se está
 *  mirando cuando alguien entra. */
export function periodosDelReporte(hoy: string, conCuota: readonly number[]): readonly number[] {
  return [...new Set([periodoDe(hoy), ...conCuota])].sort((uno, otro) => otro - uno)
}

/** La variación entre dos períodos, escrita con signo. `porcentaje` es null
 *  cuando antes era cero: no se puede porcentuar desde cero, y escribir
 *  "+∞ %" o "+100 %" sería inventar. La pantalla decide cuál de los dos
 *  muestra —las cantidades van en absoluto, la plata en porcentaje—. */
export function variacion(
  antes: number,
  ahora: number,
): { readonly absoluta: number; readonly porcentaje: number | null } {
  return {
    absoluta: ahora - antes,
    porcentaje: antes === 0 ? null : ((ahora - antes) / Math.abs(antes)) * 100,
  }
}
