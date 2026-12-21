import { ErrorDeApi, useActor, useGrupo, useRenombrarUnidad } from '@gps/api'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, TextInput } from 'react-native'
import {
  Boton,
  CAMPO,
  Campo,
  Cargando,
  Falla,
  Marco,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../../../../../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export default function Pantalla() {
  const { id, unidadId } = useLocalSearchParams<{ id: string; unidadId: string }>()
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, id)
  const { grupo, isPending, error } = useGrupo(id)
  const unidad = grupo?.unidades.find((una) => una.id === unidadId)
  const renombrar = useRenombrarUnidad()
  const [nombre, setNombre] = useState<string | null>(null)

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href={`/grupos/${id}/unidades`}>Unidades</Volver>
      <Titulo>Renombrar unidad</Titulo>
      {!puede ? (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      ) : isPending ? (
        <Cargando>Consultando la unidad…</Cargando>
      ) : error ? (
        <Falla>No se pudo consultar la unidad: {mensajeDe(error)}</Falla>
      ) : !unidad ? (
        <Vacio>No se encontró una unidad abierta con esa dirección.</Vacio>
      ) : (
        <>
          <Text className="mt-4 text-sm text-ink-muted">
            Grupo {grupo?.numero} · {grupo?.nombre} · {unidad.nombreParaMostrar}
          </Text>
          <Campo etiqueta="Nombre propio">
            <TextInput className={CAMPO} value={nombre ?? unidad.nombre} onChangeText={setNombre} />
          </Campo>
          {renombrar.error && <Falla>{mensajeDe(renombrar.error)}</Falla>}
          <Boton
            onPress={() =>
              renombrar.mutate(
                { unidadId, nombre: nombre ?? unidad.nombre },
                { onSuccess: () => router.replace(`/grupos/${id}/unidades`) },
              )
            }
            disabled={renombrar.isPending || !(nombre ?? unidad.nombre).trim()}
          >
            {renombrar.isPending ? 'Guardando…' : 'Renombrar unidad'}
          </Boton>
        </>
      )}
    </Marco>
  )
}
