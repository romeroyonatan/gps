import {
  type Grupo as GrupoDelDirectorio,
  useAlcance,
  useDistritos,
  useJefesDeGrupos,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { puedeVerPersonasDelGrupo } from '@gps/personas/dominio'
import { useState } from 'react'
import { Link } from 'wouter'
import {
  Accion,
  BOTON_SECUNDARIO,
  CAMPO,
  Cargando,
  CHEVRON,
  ChipDeRama,
  Falla,
  Icono,
  Titulo,
  Vacio,
} from '../ui'

function Grupo(props: {
  grupo: GrupoDelDirectorio
  jefes: readonly string[]
  seAbre: boolean
  administra: boolean
  jefaturaConsultada: boolean
}) {
  const contenido = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm font-bold tabular-nums">
        {props.grupo.numero}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-base font-semibold ${props.seAbre ? 'text-ink' : 'text-ink-muted'}`}
        >
          {props.grupo.nombre}
          {props.grupo.cerrado && <span className="ml-2 text-label font-medium">· Cerrado</span>}
        </span>
        <span className="mt-0.5 block truncate text-label text-ink-muted">
          {props.jefes.length > 0 ? props.jefes.join(' · ') : 'Sin jefatura registrada'}
        </span>
        {props.grupo.unidades.length === 0 ? (
          <span className="mt-1.5 block text-label text-ink-faint">
            Todavía no abrió ninguna unidad
          </span>
        ) : (
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {props.grupo.unidades.map((unidad) => (
              <li key={unidad.id}>
                <ChipDeRama rama={unidad.rama} />
              </li>
            ))}
          </ul>
        )}
      </span>
      {props.seAbre && <Icono trazos={CHEVRON} className="size-5 shrink-0 text-ink-faint" />}
    </>
  )
  const clases = 'flex min-h-[72px] items-center gap-3 border-t border-line px-4 py-2.5'

  return (
    <li>
      {props.seAbre ? (
        <Link href={`/grupos/${props.grupo.id}`} className={`${clases} active:bg-surface-3`}>
          {contenido}
        </Link>
      ) : (
        <div className={clases}>{contenido}</div>
      )}
      {props.administra && (
        <div className="flex flex-wrap gap-2 border-t border-line px-4 py-2">
          <Link
            href={`/estructura/grupos/${props.grupo.id}/administrar`}
            className={BOTON_SECUNDARIO}
          >
            Administrar grupo
          </Link>
          {!props.grupo.cerrado && props.jefaturaConsultada && props.jefes.length === 0 && (
            <Link href={`/grupos/${props.grupo.id}/puesta-en-marcha`} className={BOTON_SECUNDARIO}>
              Poner en marcha
            </Link>
          )}
        </div>
      )}
    </li>
  )
}

function coincide(texto: string, busqueda: string) {
  return texto.toLowerCase().includes(busqueda)
}

export function Estructura() {
  const alcance = useAlcance()
  const administra = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const { data, isPending, error } = useDistritos(administra)
  const [busqueda, setBusqueda] = useState('')
  const [contraidos, setContraidos] = useState<Record<string, boolean>>({})

  // El árbol lo da `estructura` y los jefes `personas`: son dos módulos, así
  // que son dos consultas y la pantalla cruza por id. El "hoy" es el de quien
  // mira, no el del servidor.
  const distritos = data?.distritos ?? []
  const jefes = useJefesDeGrupos(
    distritos.flatMap((distrito) =>
      distrito.grupos.filter((grupo) => !grupo.cerrado).map((grupo) => grupo.id),
    ),
    aFechaDeCalendario(new Date()),
  )
  const porGrupo = new Map<string, string[]>()
  for (const jefe of jefes.data?.jefesDeGrupos ?? []) {
    const suyos = porGrupo.get(jefe.grupoId) ?? []
    suyos.push(`${jefe.nombres} ${jefe.apellidos}`)
    porGrupo.set(jefe.grupoId, suyos)
  }

  // Buscar es un recorte de lo que ya está en pantalla: se filtra acá y no en
  // el servidor, que el directorio entero es una consulta sola.
  const filtro = busqueda.trim().toLowerCase()
  const filtrados = distritos.map((distrito) => ({
    ...distrito,
    expandido: filtro !== '' || !contraidos[distrito.id],
    encontrados: distrito.grupos.filter(
      (grupo) =>
        filtro === '' ||
        String(grupo.numero).includes(filtro) ||
        coincide(grupo.nombre, filtro) ||
        coincide(distrito.zona, filtro) ||
        (porGrupo.get(grupo.id) ?? []).some((jefe) => coincide(jefe, filtro)),
    ),
  }))
  const distritosAbiertos = distritos.filter((distrito) => !distrito.cerrado)
  const totalGrupos = distritosAbiertos.reduce(
    (cuantos, distrito) => cuantos + distrito.grupos.filter((grupo) => !grupo.cerrado).length,
    0,
  )
  const algunoExpandido = distritos.some((distrito) => !contraidos[distrito.id])
  const sinResultados =
    filtro !== '' && filtrados.every((distrito) => distrito.encontrados.length === 0)

  return (
    <>
      <Titulo>Estructura</Titulo>
      <Link href="/eventos" className={BOTON_SECUNDARIO}>
        Eventos
      </Link>
      {administra && (
        <Link href="/estructura/distritos/nuevo" className={`${BOTON_SECUNDARIO} mt-3`}>
          Crear distrito
        </Link>
      )}
      {isPending && <Cargando>Consultando la estructura…</Cargando>}
      {error && <Falla>No se pudo consultar la estructura: {error.message}</Falla>}
      {data?.distritos.length === 0 && <Vacio>No hay distritos cargados todavía.</Vacio>}

      {distritos.length > 0 && (
        <>
          <div className="mt-5 flex items-end gap-7">
            <p className="flex flex-col">
              <span className="text-2xl font-bold tabular-nums leading-none">
                {distritosAbiertos.length}
              </span>
              <span className="mt-1 text-label text-ink-muted">distritos abiertos</span>
            </p>
            <p className="flex flex-col">
              <span className="text-2xl font-bold tabular-nums leading-none">{totalGrupos}</span>
              <span className="mt-1 text-label text-ink-muted">grupos abiertos</span>
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              type="search"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Buscar grupo, número, zona o jefatura"
              className={`${CAMPO} min-h-12`}
            />
            <button
              type="button"
              onClick={() =>
                setContraidos(
                  Object.fromEntries(distritos.map((distrito) => [distrito.id, algunoExpandido])),
                )
              }
              className={`${BOTON_SECUNDARIO} min-h-12 shrink-0`}
            >
              {algunoExpandido ? 'Contraer todo' : 'Expandir todo'}
            </button>
          </div>

          {sinResultados && (
            <Vacio>Ningún grupo coincide. Probá con el número de grupo o la zona.</Vacio>
          )}

          <div className="mt-4 overflow-hidden rounded-xl border border-line-strong">
            {filtrados.map((distrito) => (
              <section key={distrito.id} className="border-t border-line first:border-t-0">
                <h3>
                  <button
                    type="button"
                    aria-expanded={distrito.expandido}
                    onClick={() =>
                      setContraidos((previos) => ({
                        ...previos,
                        [distrito.id]: !previos[distrito.id],
                      }))
                    }
                    className="flex min-h-16 w-full items-center gap-3 bg-surface-3 px-4 py-2.5 text-left"
                  >
                    <Icono
                      trazos={CHEVRON}
                      className={`size-5 shrink-0 text-ink-muted ${distrito.expandido ? 'rotate-90' : ''}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold">
                        Distrito {distrito.numero}
                        {distrito.cerrado && (
                          <span className="ml-2 text-label font-medium">· Cerrado</span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-ink-muted">{distrito.zona}</span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-ink-muted">
                      {filtro === ''
                        ? `${distrito.grupos.length} grupos`
                        : `${distrito.encontrados.length} de ${distrito.grupos.length}`}
                    </span>
                  </button>
                </h3>
                {administra && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2">
                    <Link
                      href={`/estructura/distritos/${distrito.id}/administrar`}
                      className={BOTON_SECUNDARIO}
                    >
                      Administrar distrito
                    </Link>
                    {!distrito.cerrado && (
                      <Accion href={`/estructura/distritos/${distrito.id}/grupos/nuevo`}>
                        Crear grupo
                      </Accion>
                    )}
                  </div>
                )}
                {distrito.expandido &&
                  (distrito.encontrados.length === 0 ? (
                    <p className="border-t border-line px-4 py-3.5 text-sm text-ink-muted">
                      Sin coincidencias en este distrito.
                    </p>
                  ) : (
                    <ul>
                      {distrito.encontrados.map((grupo) => (
                        <Grupo
                          key={grupo.id}
                          grupo={grupo}
                          jefes={porGrupo.get(grupo.id) ?? []}
                          jefaturaConsultada={jefes.isSuccess}
                          seAbre={
                            !grupo.cerrado &&
                            alcance !== null &&
                            puedeVerPersonasDelGrupo(alcance, grupo.id)
                          }
                          administra={administra}
                        />
                      ))}
                    </ul>
                  ))}
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}
