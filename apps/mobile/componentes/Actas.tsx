import {
  type DatosDelActaFragment,
  type SedeDeSalidaInput,
  useEmitirActa,
  usePersonasDelGrupo,
  useTransporte,
} from '@gps/api'
import { candidatos } from '@gps/salidas/dominio'
import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { secretoDeSesion } from '../src/sesion'
import { Boton, BotonSecundario, CAMPO, Campo, Casilla, Falla } from '../src/ui'

const CAMPOS = [
  ['lugar', 'Lugar'],
  ['direccion', 'Dirección'],
  ['localidad', 'Localidad'],
  ['provincia', 'Provincia'],
] as const

export function Actas({
  actas,
  edicion,
}: {
  actas: readonly DatosDelActaFragment[]
  edicion?: {
    ambito: 'evento' | 'permiso'
    recursoId: string
    sede?: SedeDeSalidaInput
    recorrido?: string | null
    grupoId?: string
    unidadIds?: readonly string[]
    presentes?: readonly string[]
  }
}) {
  const emitir = useEmitirActa()
  const { origen } = useTransporte()
  const [abierta, abrir] = useState(false)
  const [sede, guardarSede] = useState<SedeDeSalidaInput | null>(null)
  const [recorrido, guardarRecorrido] = useState<string | undefined>()
  const [personas, elegir] = useState<string[]>([])
  const [error, falla] = useState('')
  const lista = usePersonasDelGrupo(edicion?.grupoId ?? '', !!edicion?.grupoId && abierta)
  const elegibles = candidatos(
    (lista.data?.personas ?? []).map((p) => ({
      ...p,
      pertenencia: { ...p.pertenencia, unidadId: p.pertenencia.unidadId ?? null },
    })),
    edicion?.unidadIds ?? [],
  ).filter((p) => !edicion?.presentes?.includes(p.id))
  function cerrar() {
    abrir(false)
    guardarSede(null)
    guardarRecorrido(undefined)
    elegir([])
    emitir.reset()
  }
  async function descargar(acta: DatosDelActaFragment) {
    falla('')
    try {
      const secreto = await secretoDeSesion()
      if (!secreto) throw new Error('Volvé a iniciar sesión para descargar el acta.')
      const archivo = await File.downloadFileAsync(
        `${origen}${acta.url}`,
        new File(Paths.cache, `${acta.id}.pdf`),
        { headers: { Authorization: `Bearer ${secreto}` }, idempotent: true },
      )
      await shareAsync(archivo.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' })
    } catch (e) {
      falla(e instanceof Error ? e.message : String(e))
    }
  }
  if (!actas.length && !edicion) return null
  return (
    <View className="mt-4 gap-3 border-t border-line pt-3">
      <Text className="font-semibold text-ink">Actas de modificación</Text>
      {actas.map((acta) => (
        <BotonSecundario key={acta.id} onPress={() => void descargar(acta)}>
          Acta {acta.revision} · {acta.ambito === 'evento' ? 'Evento' : 'Grupo'} ·{' '}
          {acta.fecha.slice(0, 10)}
        </BotonSecundario>
      ))}
      {error && <Falla>{error}</Falla>}
      {edicion && !abierta && (
        <BotonSecundario onPress={() => abrir(true)}>Nueva acta</BotonSecundario>
      )}
      {edicion && abierta && (
        <View className="gap-2">
          {edicion.sede && (
            <Casilla
              marcada={!!sede}
              onCambiar={() => guardarSede(sede ? null : (edicion.sede ?? null))}
            >
              <Text className="text-ink">Cambiar sede</Text>
            </Casilla>
          )}
          {sede &&
            CAMPOS.map(([id, etiqueta]) => (
              <Campo key={id} etiqueta={etiqueta}>
                <TextInput
                  accessibilityLabel={etiqueta}
                  className={CAMPO}
                  value={sede[id]}
                  onChangeText={(valor) => guardarSede({ ...sede, [id]: valor })}
                />
              </Campo>
            ))}
          <Casilla
            marcada={recorrido !== undefined}
            onCambiar={() =>
              guardarRecorrido(recorrido === undefined ? (edicion.recorrido ?? '') : undefined)
            }
          >
            <Text className="text-ink">Cambiar recorrido</Text>
          </Casilla>
          {recorrido !== undefined && (
            <Campo etiqueta="Nuevo recorrido">
              <TextInput
                accessibilityLabel="Nuevo recorrido"
                className={CAMPO}
                value={recorrido}
                onChangeText={guardarRecorrido}
              />
            </Campo>
          )}
          {elegibles.length > 0 && <Text className="text-ink">Incorporar a la nómina</Text>}
          {elegibles.map((p) => (
            <Casilla
              key={p.id}
              marcada={personas.includes(p.id)}
              onCambiar={() =>
                elegir(
                  personas.includes(p.id)
                    ? personas.filter((id) => id !== p.id)
                    : [...personas, p.id],
                )
              }
            >
              <Text className="text-ink">
                {p.apellidos}, {p.nombres}
              </Text>
            </Casilla>
          ))}
          {lista.error && <Falla>{lista.error.message}</Falla>}
          {emitir.error && <Falla>{emitir.error.message}</Falla>}
          <Boton
            disabled={emitir.isPending}
            onPress={() =>
              emitir.mutate(
                {
                  ambito: edicion.ambito,
                  recursoId: edicion.recursoId,
                  ...(sede
                    ? {
                        sede: {
                          lugar: sede.lugar,
                          direccion: sede.direccion,
                          localidad: sede.localidad,
                          provincia: sede.provincia,
                        },
                      }
                    : {}),
                  ...(recorrido !== undefined ? { recorrido } : {}),
                  personaIds: personas,
                },
                { onSuccess: cerrar },
              )
            }
          >
            Emitir acta
          </Boton>
          <BotonSecundario onPress={cerrar}>Cancelar</BotonSecundario>
        </View>
      )}
    </View>
  )
}
