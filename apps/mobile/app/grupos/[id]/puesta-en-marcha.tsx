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
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { DatosPersonales } from '../../../componentes/DatosPersonales'
import { EnlaceDeActivacion } from '../../../componentes/EnlaceDeActivacion'
import {
  Boton,
  BotonSecundario,
  CAMPO,
  Campo,
  Cargando,
  Falla,
  Filtros,
  Marco,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../../../src/ui'

const VACIO: DatosDePersona = {
  tipoDeDocumento: 'dni',
  numeroDeDocumento: '',
  nombres: '',
  apellidos: '',
  fechaDeNacimiento: '',
  domicilio: '',
  telefonoDeContacto: '',
}

const SEXOS: readonly { id: SexoDeUnidad; etiqueta: string }[] = [
  { id: 'masculina', etiqueta: 'Masculina' },
  { id: 'femenina', etiqueta: 'Femenina' },
  { id: 'mixta', etiqueta: 'Mixta' },
]

export default function Pantalla() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const actor = useActor()
  const { grupo, distrito, isPending, error } = useGrupo(id)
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

  async function enviar() {
    const unidadId = 'unidad_de_puesta_en_marcha'
    const ingreso: DatosDeIngreso = {
      grupoId: id,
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
        grupoId: id,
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
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href="/">Estructura</Volver>
      <Titulo acompaña="Abrí la primera unidad, designá la jefatura y generá su enlace de activación.">
        Poner en marcha
      </Titulo>

      {!puede && <Nota>Sólo Administración diocesana puede poner en marcha un grupo.</Nota>}
      {isPending && <Cargando>Consultando el grupo…</Cargando>}
      {error && <Falla>No se pudo consultar el grupo: {error.message}</Falla>}
      {jefes.error && <Falla>No se pudo consultar la jefatura: {jefes.error.message}</Falla>}

      {personaId ? (
        <View className="mt-5">
          <Text className="text-sm text-ink-muted">
            Grupo {grupo?.numero} — {grupo?.nombre} ya tiene su primera unidad y jefatura.
          </Text>
          <EnlaceDeActivacion personaId={personaId} nombre={datos.nombres} />
          <View className="mt-4">
            <BotonSecundario onPress={() => router.replace('/')}>
              Volver a la estructura
            </BotonSecundario>
          </View>
        </View>
      ) : (
        !isPending &&
        !error &&
        (grupo ? (
          jefes.isPending ? (
            <Cargando>Consultando la jefatura…</Cargando>
          ) : jefes.error ? null : jefes.data?.jefesDeGrupos.length ? (
            <Vacio>El grupo ya tiene jefatura vigente y se autogestiona.</Vacio>
          ) : puede ? (
            <View className="mt-5 gap-5">
              <Text className="text-sm text-ink-muted">
                {distrito ? `Distrito ${distrito.numero} · ${distrito.zona} · ` : ''}
                Grupo {grupo.numero} — {grupo.nombre}
              </Text>

              <View className="gap-4 border-b border-line pb-5">
                <Text className="text-lg font-bold text-ink">Primera unidad</Text>
                <Campo etiqueta="Rama">
                  <Filtros
                    opciones={RAMAS.map((una) => ({ id: una.id, etiqueta: una.nombre }))}
                    valor={rama}
                    onElegir={setRama}
                  />
                </Campo>
                <Campo etiqueta="Sexo de la unidad">
                  <Filtros opciones={SEXOS} valor={sexo} onElegir={setSexo} />
                </Campo>
                <Campo etiqueta="Nombre propio" problema={problemaDe('unidad')}>
                  <TextInput
                    className={CAMPO}
                    value={nombreDeUnidad}
                    onChangeText={setNombreDeUnidad}
                    placeholder="Ej. San Jorge"
                  />
                </Campo>
              </View>

              <View className="gap-4">
                <Text className="text-lg font-bold text-ink">Primera jefatura</Text>
                <DatosPersonales datos={datos} onCambiar={setDatos} problemaDe={problemaDe} />
              </View>

              {problemas.length > 0 && (
                <View className="gap-1">
                  {problemas.map((problema) => (
                    <Text
                      key={`${problema.campo}-${problema.mensaje}`}
                      className="text-sm text-danger"
                    >
                      {problema.mensaje}
                    </Text>
                  ))}
                </View>
              )}
              {ponerEnMarcha.error && (
                <Falla>
                  {ponerEnMarcha.error instanceof ErrorDeApi
                    ? ponerEnMarcha.error.errores.join(' ')
                    : ponerEnMarcha.error.message}
                </Falla>
              )}
              <Boton onPress={enviar} disabled={ponerEnMarcha.isPending}>
                {ponerEnMarcha.isPending ? 'Guardando…' : 'Poner en marcha'}
              </Boton>
            </View>
          ) : null
        ) : (
          <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
        ))
      )}
    </Marco>
  )
}
