import { useAlcance, useCrearDistrito } from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { router } from 'expo-router'
import { useState } from 'react'
import { TextInput } from 'react-native'
import { Boton, CAMPO, Campo, Falla, Marco, Nota, Titulo, Volver } from '../../../src/ui'

export default function Pantalla() {
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const crear = useCrearDistrito()
  const [numero, setNumero] = useState('')
  const [zona, setZona] = useState('')

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href="/">Estructura</Volver>
      <Titulo>Crear distrito</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : (
        <>
          <Campo etiqueta="Número">
            <TextInput
              className={CAMPO}
              value={numero}
              onChangeText={setNumero}
              keyboardType="number-pad"
            />
          </Campo>
          <Campo etiqueta="Zona">
            <TextInput className={CAMPO} value={zona} onChangeText={setZona} />
          </Campo>
          {crear.error && <Falla>{crear.error.message}</Falla>}
          <Boton
            onPress={() =>
              crear.mutate(
                { numero: Number(numero), zona },
                { onSuccess: () => router.replace('/') },
              )
            }
            disabled={crear.isPending || !numero || !zona.trim()}
          >
            {crear.isPending ? 'Creando…' : 'Crear distrito'}
          </Boton>
        </>
      )}
    </Marco>
  )
}
