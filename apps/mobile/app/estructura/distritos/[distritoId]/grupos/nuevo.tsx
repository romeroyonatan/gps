import { ErrorDeApi, useAlcance, useCrearGrupo, useDistritos } from '@gps/api'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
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
  const { distritoId } = useLocalSearchParams<{ distritoId: string }>()
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos()
  const distrito = consulta.data?.distritos.find((uno) => uno.id === distritoId)
  const crear = useCrearGrupo()
  const [numero, setNumero] = useState('')
  const [nombre, setNombre] = useState('')

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href="/">Estructura</Volver>
      <Titulo>Crear grupo</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el distrito…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el distrito: {mensajeDe(consulta.error)}</Falla>
      ) : !distrito || distrito.cerrado ? (
        <Vacio>Elegí un distrito abierto desde Estructura para crear el grupo.</Vacio>
      ) : (
        <>
          <Text className="mt-4 text-sm text-ink-muted">
            Distrito {distrito.numero} · {distrito.zona}
          </Text>
          <Campo etiqueta="Número">
            <TextInput
              className={CAMPO}
              value={numero}
              onChangeText={setNumero}
              keyboardType="number-pad"
            />
          </Campo>
          <Campo etiqueta="Nombre">
            <TextInput className={CAMPO} value={nombre} onChangeText={setNombre} />
          </Campo>
          {crear.error && <Falla>{mensajeDe(crear.error)}</Falla>}
          <Boton
            onPress={() =>
              crear.mutate(
                { numero: Number(numero), nombre, distritoId },
                { onSuccess: () => router.replace('/') },
              )
            }
            disabled={crear.isPending || !numero || !nombre.trim()}
          >
            {crear.isPending ? 'Creando…' : 'Crear grupo vacío'}
          </Boton>
        </>
      )}
    </Marco>
  )
}
