import { usePersona as useFichaDePersona } from '@gps/api'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Cargando, Falla, FILA, Marco, Vacio, Volver } from '../src/ui'

export type Persona = NonNullable<ReturnType<typeof useFichaDePersona>['data']>

/** La cáscara de las tres pantallas de una persona: el mismo scroll, el mismo
 *  camino de vuelta, la misma carga y el mismo vacío. */
export function PantallaDePersona(props: {
  personaId: string
  volverA: string
  volverTexto: string
  children: (persona: Persona) => ReactNode
}) {
  const { data: persona, isPending, error } = useFichaDePersona(props.personaId)

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href={props.volverA}>{props.volverTexto}</Volver>
      {isPending && <Cargando>Consultando la ficha…</Cargando>}
      {error && <Falla>No se pudo consultar la ficha: {error.message}</Falla>}
      {!isPending && !error && !persona && (
        <Vacio>No hay ninguna persona de este grupo con esa dirección.</Vacio>
      )}
      {persona && props.children(persona)}
    </Marco>
  )
}

/** Un dato con su nombre a la izquierda, en la fila de 56px de la guía. La
 *  gemela del `Dato` de web. */
export function Dato(props: { nombre: string; children: ReactNode; onPress?: () => void }) {
  // Subrayado sólo cuando se toca: sin eso nadie sabe que el número llama. Es
  // lo mismo que hace el enlace `tel:` de la web.
  const valor = (
    <Text
      className={`shrink text-right text-sm font-semibold text-ink ${props.onPress ? 'underline' : ''}`}
    >
      {props.children}
    </Text>
  )
  return (
    <View className={`${FILA} justify-between`}>
      <Text className="text-sm text-ink-muted">{props.nombre}</Text>
      {/* Con `onPress` el valor se toca —el teléfono llama—, y sigue siendo la
          misma fila que en la web, no una acción aparte. */}
      {props.onPress ? (
        <Pressable accessibilityRole="button" onPress={props.onPress} className="shrink">
          {valor}
        </Pressable>
      ) : (
        valor
      )}
    </View>
  )
}
