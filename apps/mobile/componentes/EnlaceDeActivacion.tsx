import { useInvitar } from '@gps/api'
import { Pressable, Share, Text, View } from 'react-native'
import { AccionAlMargen, Falla } from '../src/ui'

/** Emite el enlace de un solo uso y abre la hoja nativa para compartirlo. */
export function EnlaceDeActivacion(props: { personaId: string; nombre: string }) {
  const invitar = useInvitar()
  const url = invitar.data?.invitar.url ?? null

  if (!url) {
    return (
      <View>
        <AccionAlMargen
          onPress={() => invitar.mutate({ personaId: props.personaId, tipo: 'activacion' })}
          disabled={invitar.isPending}
        >
          {invitar.isPending ? 'Generando…' : 'Generar enlace de acceso'}
        </AccionAlMargen>
        {invitar.error && <Falla>{invitar.error.message}</Falla>}
      </View>
    )
  }

  return (
    <View className="mt-3 rounded-lg bg-warn-soft p-3">
      <Text className="text-sm text-warn">
        Este enlace le da acceso a {props.nombre} y se ve una sola vez. Vence en siete días.
      </Text>
      <Text className="mt-1.5 text-sm text-warn">{url}</Text>
      <Pressable
        accessibilityRole="button"
        className="mt-2 min-h-9 justify-center"
        onPress={() => {
          void Share.share({ message: `Activá tu acceso a GPS: ${url}` })
        }}
      >
        <Text className="text-sm font-semibold text-warn underline">Compartir</Text>
      </Pressable>
    </View>
  )
}
