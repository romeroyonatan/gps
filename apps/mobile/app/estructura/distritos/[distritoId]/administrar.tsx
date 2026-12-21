import {
  ErrorDeApi,
  useAlcance,
  useCerrarDistrito,
  useCorregirDistrito,
  useDistritos,
  useReabrirDistrito,
} from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Text, TextInput, View } from 'react-native'
import {
  AccionAlMargen,
  Boton,
  BotonSecundario,
  CAMPO,
  Campo,
  Cargando,
  Falla,
  Marco,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../../../../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export default function Pantalla() {
  const { distritoId } = useLocalSearchParams<{ distritoId: string }>()
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos(puede)
  const distrito = consulta.data?.distritos.find((uno) => uno.id === distritoId)
  const corregir = useCorregirDistrito()
  const cerrar = useCerrarDistrito()
  const reabrir = useReabrirDistrito()
  const [zona, setZona] = useState<string | null>(null)
  const tieneGruposAbiertos = distrito?.grupos.some((grupo) => !grupo.cerrado) ?? false

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href="/">Estructura</Volver>
      <Titulo>Administrar distrito</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el distrito…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el distrito: {mensajeDe(consulta.error)}</Falla>
      ) : !distrito ? (
        <Vacio>No se encontró ese distrito.</Vacio>
      ) : (
        <View className="mt-5 gap-4">
          <Text className="text-sm text-ink-muted">
            Distrito {distrito.numero} · {distrito.zona}
          </Text>
          <Campo etiqueta="Zona">
            <TextInput className={CAMPO} value={zona ?? distrito.zona} onChangeText={setZona} />
          </Campo>
          {corregir.error && <Falla>{mensajeDe(corregir.error)}</Falla>}
          <Boton
            onPress={() =>
              corregir.mutate(
                { distritoId, zona: zona ?? distrito.zona },
                { onSuccess: () => router.replace('/') },
              )
            }
            disabled={corregir.isPending || !(zona ?? distrito.zona).trim()}
          >
            {corregir.isPending ? 'Guardando…' : 'Corregir zona'}
          </Boton>
          {distrito.cerrado ? (
            <BotonSecundario
              onPress={() =>
                reabrir.mutate({ distritoId }, { onSuccess: () => router.replace('/') })
              }
              disabled={reabrir.isPending}
            >
              {reabrir.isPending ? 'Reabriendo…' : 'Reabrir distrito'}
            </BotonSecundario>
          ) : (
            <>
              {tieneGruposAbiertos && (
                <Nota>Para cerrar este distrito, primero cerrá sus grupos abiertos.</Nota>
              )}
              <AccionAlMargen
                onPress={() =>
                  Alert.alert('Cerrar distrito', `¿Cerrar el distrito ${distrito.numero}?`, [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Cerrar',
                      style: 'destructive',
                      onPress: () =>
                        cerrar.mutate({ distritoId }, { onSuccess: () => router.replace('/') }),
                    },
                  ])
                }
                disabled={cerrar.isPending || tieneGruposAbiertos}
              >
                Cerrar distrito
              </AccionAlMargen>
            </>
          )}
          {cerrar.error && <Falla>{mensajeDe(cerrar.error)}</Falla>}
          {reabrir.error && <Falla>{mensajeDe(reabrir.error)}</Falla>}
        </View>
      )}
    </Marco>
  )
}
