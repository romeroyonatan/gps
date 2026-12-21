import type { Actor, Alcance } from '@gps/core'
import type { Distrito, Grupo, GrupoConUnidades, SexoDeUnidad, Unidad } from './modelos'
import type { Rama } from './ramas'

export interface TramoDeDistritoDeGrupo {
  readonly grupoId: string
  readonly distritoId: string
  readonly desde: string
  readonly hasta: string | null
}

declare module '@gps/core' {
  interface Eventos {
    GrupoCerrado: { readonly grupoId: string; readonly fecha: string }
    DistritoCerrado: { readonly distritoId: string; readonly fecha: string }
  }
}

/** Lo que estructura le publica a los otros modulos, y nada mas.
 *
 *  Es deliberadamente mas chica que ServicioDeEstructura: crear un distrito o
 *  cerrar un grupo son operaciones de este modulo y de nadie mas. La regla que
 *  esto impone -interfaz publica declarada, contenido privado- es la de los
 *  package interfaces de SAP y la del modificador `global` de Salesforce, y la
 *  mitad que importa es la segunda.
 *
 *  Vive en /dominio y no en /servidor porque /servidor es privado: son tipos
 *  puros, sin estado, que cualquiera puede leer. */
export interface Estructura {
  /** Expande los ámbitos organizativos del actor a distritos y grupos visibles. */
  expandirAlcance(actor: Actor): Promise<Alcance>

  /** El grupo con sus unidades abiertas, o null si no existe o esta cerrado.
   *  Las unidades y no las ramas: quien da de alta a alguien necesita saber en
   *  cual de las dos tropas lo pone, y las ramas abiertas salen de ahi con
   *  ramasDeLasUnidades.
   *
   *  Un grupo cerrado devuelve null igual que no aparece en listarDistritos:
   *  para los otros modulos no existe. Asi "no se puede inscribir a nadie en un
   *  grupo cerrado" sale gratis, sin una regla aparte. El dia que alguien
   *  necesite leer un grupo cerrado -el historial de quien estuvo ahi- se
   *  agrega el metodo que lo diga, con su consumidor. */
  obtenerGrupo(grupoId: string): Promise<GrupoConUnidades | null>

  /** Si el distrito existe y sigue abierto. Booleano y no el Distrito entero
   *  porque el unico consumidor -validar el ambito de un cargo distrital- no
   *  necesita mas: el dia que alguien necesite leerlo, se agrega el metodo que
   *  lo devuelva, con su consumidor. */
  distritoEstaAbierto(distritoId: string): Promise<boolean>

  /** Todos los grupos conocidos, incluso los cerrados: una deuda no desaparece
   * cuando cierra el grupo que la contrajo. */
  listarGrupos(): Promise<readonly Grupo[]>

  /** Los distritos conocidos, incluso los cerrados, sin sus grupos. Es mas
   *  chico que listarDistritos del servicio -que arma el arbol entero y pide
   *  alcance- porque el unico consumidor, el reporte de cobranza de Tesoreria,
   *  ya tiene los grupos y solo necesita como se llama cada distrito para
   *  agrupar por el. Cerrados incluidos por lo mismo que los grupos: lo que se
   *  factura en un periodo no se borra cuando el distrito deja de existir. */
  listarDistritosSinGrupos(): Promise<readonly Distrito[]>

  /** Todos los períodos históricos de distrito de los grupos, incluso los cerrados. */
  historialDeDistritosDeGrupos(): Promise<readonly TramoDeDistritoDeGrupo[]>

  /** Abre la primera unidad durante la puesta en marcha. Sólo se usa desde
   * personas; no tiene mutation propia, porque la política de Administración
   * depende de que el grupo todavía no tenga jefatura vigente. */
  abrirUnidadParaPuestaEnMarcha(
    alcance: Alcance,
    datos: { grupoId: string; rama: Rama; sexo: SexoDeUnidad; nombre: string },
  ): Promise<Unidad>

  /** Cierra una unidad vacía. Personas verifica primero sus pertenencias vigentes. */
  cerrarUnidad(alcance: Alcance, grupoId: string, unidadId: string): Promise<void>

  /** Los ids de los grupos que estaban abiertos el dia `fecha` (aaaa-mm-dd).
   *  Cerrado ese mismo dia todavia cuenta como abierto, igual que estaVigente
   *  incluye las dos puntas.
   *
   *  Lleva fecha y obtenerGrupo no, porque las dos preguntas son distintas:
   *  aquella es "se puede inscribir a alguien hoy" y esta es "existia el dia de
   *  la declaracion". Un grupo que cerro en octubre tuvo nomina en mayo. */
  gruposAbiertosEn(fecha: string): Promise<ReadonlySet<string>>
}
