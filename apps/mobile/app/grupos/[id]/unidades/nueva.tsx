import { ErrorDeApi, useAbrirUnidad, useActor, useGrupo } from '@gps/api'
import {
  puedeAdministrarUnidades,
  RAMAS,
  type Rama,
  type SexoDeUnidad,
} from '@gps/estructura/dominio'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, TextInput } from 'react-native'
import {
  Boton,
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
} from '../../../../src/ui'

const SEXOS: readonly { id: SexoDeUnidad; etiqueta: string }[] = [
  { id: 'masculina', etiqueta: 'Masculina' },
  { id: 'femenina', etiqueta: 'Femenina' },
  { id: 'mixta', etiqueta: 'Mixta' },
]

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export default function Pantalla() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, id)
  const { grupo, isPending, error } = useGrupo(id)
  const abrir = useAbrirUnidad()
  const [rama, setRama] = useState<Rama>('lobatos')
  const [sexo, setSexo] = useState<SexoDeUnidad>('mixta')
  const [nombre, setNombre] = useState('')

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href={`/grupos/${id}/unidades`}>Unidades</Volver>
      <Titulo>Abrir una unidad</Titulo>
      {!puede ? (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      ) : isPending ? (
        <Cargando>Consultando el grupo…</Cargando>
      ) : error ? (
        <Falla>No se pudo consultar el grupo: {mensajeDe(error)}</Falla>
      ) : !grupo ? (
        <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
      ) : (
        <>
          <Text className="mt-4 text-sm text-ink-muted">
            Grupo {grupo.numero} · {grupo.nombre}
          </Text>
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
          <Campo etiqueta="Nombre propio">
            <TextInput
              className={CAMPO}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Ej. San Jorge"
            />
          </Campo>
          {abrir.error && <Falla>{mensajeDe(abrir.error)}</Falla>}
          <Boton
            onPress={() =>
              abrir.mutate(
                { grupoId: id, rama, sexo, nombre },
                { onSuccess: () => router.replace(`/grupos/${id}/unidades`) },
              )
            }
            disabled={abrir.isPending || !nombre.trim()}
          >
            {abrir.isPending ? 'Abriendo…' : 'Abrir unidad'}
          </Boton>
        </>
      )}
    </Marco>
  )
}
