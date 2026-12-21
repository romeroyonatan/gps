import { ErrorDeApi, useActor, useGrupo, useJefesDeGrupos, usePonerEnMarcha } from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import {
  puedeAdministrarEstructura,
  RAMAS,
  type Rama,
  type SexoDeUnidad,
} from '@gps/estructura/dominio'
import {
  type DatosDeIngreso,
  type DatosDePersona,
  type Problema,
  validarIngreso,
  validarPersona,
} from '@gps/personas/dominio'
import { type FormEvent, useState } from 'react'
import { Link } from 'wouter'
import { EnlaceDeActivacion } from '../componentes/EnlaceDeActivacion'
import {
  BOTON_PRINCIPAL,
  BOTON_SECUNDARIO,
  CAMPO,
  Campo,
  Cargando,
  Falla,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../ui'
import { DatosPersonales } from './DatosPersonales'

const VACIO: DatosDePersona = {
  tipoDeDocumento: 'dni',
  numeroDeDocumento: '',
  nombres: '',
  apellidos: '',
  fechaDeNacimiento: '',
  domicilio: '',
  telefonoDeContacto: '',
}

const SEXOS: readonly { id: SexoDeUnidad; nombre: string }[] = [
  { id: 'masculina', nombre: 'Masculina' },
  { id: 'femenina', nombre: 'Femenina' },
  { id: 'mixta', nombre: 'Mixta' },
]

export function PuestaEnMarcha(props: { grupoId: string }) {
  const actor = useActor()
  const { grupo, distrito, isPending, error } = useGrupo(props.grupoId)
  const hoy = new Date()
  const fecha = aFechaDeCalendario(hoy)
  const jefes = useJefesDeGrupos(grupo ? [grupo.id] : [], fecha)
  const ponerEnMarcha = usePonerEnMarcha()
  const [datos, setDatos] = useState<DatosDePersona>(VACIO)
  const [rama, setRama] = useState<Rama>('lobatos')
  const [sexo, setSexo] = useState<SexoDeUnidad>('mixta')
  const [nombreDeUnidad, setNombreDeUnidad] = useState('')
  const [problemas, setProblemas] = useState<readonly Problema[]>([])
  const [personaId, setPersonaId] = useState<string | null>(null)

  const puede = actor !== null && puedeAdministrarEstructura(actor)
  const problemaDe = (campo: Problema['campo']) =>
    problemas.find((problema) => problema.campo === campo)?.mensaje

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    const unidadId = 'unidad_de_puesta_en_marcha'
    const ingreso: DatosDeIngreso = {
      grupoId: props.grupoId,
      categoria: 'activo',
      unidadId,
      desde: fecha,
      cargos: [{ cargo: 'jefeDeGrupo', hasta: null }],
    }
    const encontrados = [
      ...validarPersona(datos, hoy),
      ...validarIngreso(ingreso, [{ id: unidadId }], hoy),
      ...(nombreDeUnidad.trim()
        ? []
        : [{ campo: 'unidad' as const, mensaje: 'La unidad necesita un nombre.' }]),
    ]
    setProblemas(encontrados)
    if (encontrados.length > 0) return

    try {
      const respuesta = await ponerEnMarcha.mutateAsync({
        grupoId: props.grupoId,
        rama,
        sexo,
        nombreDeUnidad,
        datosDePersona: datos,
      })
      setPersonaId(respuesta.ponerEnMarcha)
    } catch {
      // TanStack Query conserva el error para mostrarlo debajo del formulario.
    }
  }

  return (
    <>
      <Volver href="/">Estructura</Volver>
      <Titulo acompaña="Abrí la primera unidad, designá la jefatura y generá su enlace de activación.">
        Poner en marcha
      </Titulo>

      {!puede && <Nota>Sólo Administración diocesana puede poner en marcha un grupo.</Nota>}
      {isPending && <Cargando>Consultando el grupo…</Cargando>}
      {error && <Falla>No se pudo consultar el grupo: {error.message}</Falla>}
      {jefes.error && <Falla>No se pudo consultar la jefatura: {jefes.error.message}</Falla>}

      {personaId ? (
        <section className="mt-5">
          <p className="text-sm text-ink-muted">
            Grupo {grupo?.numero} — {grupo?.nombre} ya tiene su primera unidad y jefatura.
          </p>
          <EnlaceDeActivacion personaId={personaId} nombre={datos.nombres} />
          <Link href="/" className={`${BOTON_SECUNDARIO} mt-4`}>
            Volver a Estructura
          </Link>
        </section>
      ) : (
        !isPending &&
        !error &&
        (grupo ? (
          jefes.isPending ? (
            <Cargando>Consultando la jefatura…</Cargando>
          ) : jefes.error ? null : jefes.data?.jefesDeGrupos.length ? (
            <Vacio>El grupo ya tiene jefatura vigente y se autogestiona.</Vacio>
          ) : puede ? (
            <form onSubmit={enviar} className="mt-5 max-w-2xl space-y-5">
              <p className="text-sm text-ink-muted">
                {distrito ? `Distrito ${distrito.numero} · ${distrito.zona} · ` : ''}
                Grupo {grupo.numero} — {grupo.nombre}
              </p>

              <fieldset className="space-y-4 border-b border-line pb-5">
                <legend className="text-lg font-bold">Primera unidad</legend>
                <Campo etiqueta="Rama">
                  <select
                    value={rama}
                    onChange={(evento) => setRama(evento.target.value as Rama)}
                    className={`${CAMPO} min-h-12`}
                  >
                    {RAMAS.map((una) => (
                      <option key={una.id} value={una.id}>
                        {una.nombre} · {una.unidad}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo etiqueta="Sexo de la unidad">
                  <select
                    value={sexo}
                    onChange={(evento) => setSexo(evento.target.value as SexoDeUnidad)}
                    className={`${CAMPO} min-h-12`}
                  >
                    {SEXOS.map((uno) => (
                      <option key={uno.id} value={uno.id}>
                        {uno.nombre}
                      </option>
                    ))}
                  </select>
                </Campo>
                <Campo etiqueta="Nombre propio" problema={problemaDe('unidad')}>
                  <input
                    required
                    value={nombreDeUnidad}
                    onChange={(evento) => setNombreDeUnidad(evento.target.value)}
                    placeholder="Ej. San Jorge"
                    className={`${CAMPO} min-h-12`}
                  />
                </Campo>
              </fieldset>

              <fieldset className="space-y-4">
                <legend className="text-lg font-bold">Primera jefatura</legend>
                <DatosPersonales
                  datos={datos}
                  onCambiar={setDatos}
                  problemaDe={problemaDe}
                  hoy={hoy}
                />
              </fieldset>

              {problemas.length > 0 && (
                <ul className="space-y-1 text-sm text-danger">
                  {problemas.map((problema) => (
                    <li key={`${problema.campo}-${problema.mensaje}`}>{problema.mensaje}</li>
                  ))}
                </ul>
              )}
              {ponerEnMarcha.error && (
                <Falla>
                  {ponerEnMarcha.error instanceof ErrorDeApi
                    ? ponerEnMarcha.error.errores.join(' ')
                    : ponerEnMarcha.error.message}
                </Falla>
              )}
              <button type="submit" disabled={ponerEnMarcha.isPending} className={BOTON_PRINCIPAL}>
                {ponerEnMarcha.isPending ? 'Guardando…' : 'Poner en marcha'}
              </button>
            </form>
          ) : null
        ) : (
          <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
        ))
      )}
    </>
  )
}
