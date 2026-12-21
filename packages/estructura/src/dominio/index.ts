export type {
  Distrito,
  DistritoConGrupos,
  Grupo,
  GrupoConUnidades,
  SexoDeUnidad,
  Unidad,
} from './modelos'
export { accesoAlModulo, puedeAdministrarEstructura, puedeAdministrarUnidades } from './politicas'
export type { Estructura, TramoDeDistritoDeGrupo } from './publico'
export type { Rama } from './ramas'
export { etiquetaDeEdades, RAMAS, ramaDelCatalogo, ramaParaEdad } from './ramas'
export { nombreDeLaUnidad, ramasDeLasUnidades } from './unidades'
