import {
  ErrorDeApi,
  useAlcance,
  useCerrarGrupo,
  useCorregirGrupo,
  useDistritos,
  useJefesDeGrupos,
  usePasarGrupoDeDistrito,
  useReabrirGrupo,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, Text, TextInput, View } from 'react-native'
import { EnlaceDeActivacion } from '../../../../componentes/EnlaceDeActivacion'
import {
  AccionAlMargen,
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
} from '../../../../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export default function Pantalla() {
  const { grupoId } = useLocalSearchParams<{ grupoId: string }>()
  const alcance = useAlcance()
  const puede = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const consulta = useDistritos(puede)
  const distrito = consulta.data?.distritos.find((uno) =>
    uno.grupos.some((grupo) => grupo.id === grupoId),
  )
  const grupo = distrito?.grupos.find((uno) => uno.id === grupoId)
  const jefes = useJefesDeGrupos(
    puede && grupo && !grupo.cerrado ? [grupo.id] : [],
    aFechaDeCalendario(new Date()),
  )
  const corregir = useCorregirGrupo()
  const pasar = usePasarGrupoDeDistrito()
  const cerrar = useCerrarGrupo()
  const reabrir = useReabrirGrupo()
  const [nombre, setNombre] = useState<string | null>(null)
  const [destino, setDestino] = useState<string | null>(null)
  const destinos = consulta.data?.distritos.filter((uno) => !uno.cerrado) ?? []
  const opciones = destinos
    .filter((uno) => uno.id !== distrito?.id)
    .map((uno) => ({ id: uno.id, etiqueta: `Distrito ${uno.numero} · ${uno.zona}` }))

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Volver href="/">Estructura</Volver>
      <Titulo>Administrar grupo</Titulo>
      {!puede ? (
        <Nota>Sólo Administración diocesana puede administrar la estructura.</Nota>
      ) : consulta.isPending ? (
        <Cargando>Consultando el grupo…</Cargando>
      ) : consulta.error ? (
        <Falla>No se pudo consultar el grupo: {mensajeDe(consulta.error)}</Falla>
      ) : !grupo || !distrito ? (
        <Vacio>No se encontró ese grupo.</Vacio>
      ) : (
        <View className="mt-5 gap-4">
          <Text className="text-sm text-ink-muted">
            Grupo {grupo.numero} · {grupo.nombre} · Distrito {distrito.numero} · {distrito.zona}
          </Text>
          {!grupo.cerrado && (
            <View className="gap-2 border-t border-line pt-4">
              <Text className="text-lg font-bold text-ink">Acceso de la jefatura</Text>
              {jefes.isPending ? (
                <Cargando>Consultando la jefatura…</Cargando>
              ) : jefes.error ? (
                <Falla>No se pudo consultar la jefatura: {mensajeDe(jefes.error)}</Falla>
              ) : jefes.data?.jefesDeGrupos.length ? (
                jefes.data.jefesDeGrupos.map((jefe) => (
                  <View key={jefe.personaId}>
                    <Text className="text-sm text-ink-muted">
                      {jefe.nombres} {jefe.apellidos}
                    </Text>
                    <EnlaceDeActivacion personaId={jefe.personaId} nombre={jefe.nombres} />
                  </View>
                ))
              ) : (
                <>
                  <Text className="text-sm text-ink-muted">
                    El grupo todavía no tiene jefatura vigente.
                  </Text>
                  <BotonSecundario
                    onPress={() => router.push(`/grupos/${grupo.id}/puesta-en-marcha`)}
                  >
                    Poner en marcha
                  </BotonSecundario>
                </>
              )}
            </View>
          )}
          <Campo etiqueta="Nombre">
            <TextInput className={CAMPO} value={nombre ?? grupo.nombre} onChangeText={setNombre} />
          </Campo>
          {corregir.error && <Falla>{mensajeDe(corregir.error)}</Falla>}
          <Boton
            onPress={() =>
              corregir.mutate(
                { grupoId, nombre: nombre ?? grupo.nombre },
                { onSuccess: () => router.replace('/') },
              )
            }
            disabled={corregir.isPending || !(nombre ?? grupo.nombre).trim()}
          >
            {corregir.isPending ? 'Guardando…' : 'Corregir nombre'}
          </Boton>

          {!grupo.cerrado && opciones.length > 0 && (
            <View className="gap-3 border-t border-line pt-4">
              <Campo etiqueta="Pasar a otro distrito">
                <Filtros opciones={opciones} valor={destino} onElegir={setDestino} />
              </Campo>
              {pasar.error && <Falla>{mensajeDe(pasar.error)}</Falla>}
              <BotonSecundario
                onPress={() =>
                  destino &&
                  pasar.mutate(
                    { grupoId, distritoId: destino },
                    { onSuccess: () => router.replace('/') },
                  )
                }
                disabled={pasar.isPending || !destino}
              >
                {pasar.isPending ? 'Pasando…' : 'Pasar de distrito'}
              </BotonSecundario>
            </View>
          )}

          {grupo.cerrado ? (
            distrito.cerrado ? (
              <Nota>Reabrí primero el distrito para poder reabrir este grupo.</Nota>
            ) : (
              <BotonSecundario
                onPress={() =>
                  reabrir.mutate({ grupoId }, { onSuccess: () => router.replace('/') })
                }
                disabled={reabrir.isPending}
              >
                {reabrir.isPending ? 'Reabriendo…' : 'Reabrir grupo'}
              </BotonSecundario>
            )
          ) : (
            <AccionAlMargen
              onPress={() =>
                Alert.alert(
                  'Cerrar grupo',
                  `Se terminarán las pertenencias y los cargos, se cerrarán sus unidades y se anularán los permisos pendientes. ¿Cerrar el grupo Nº${grupo.numero}?`,
                  [
                    { text: 'Cancelar', style: 'cancel' },
                    {
                      text: 'Cerrar',
                      style: 'destructive',
                      onPress: () =>
                        cerrar.mutate({ grupoId }, { onSuccess: () => router.replace('/') }),
                    },
                  ],
                )
              }
              disabled={cerrar.isPending}
            >
              Cerrar grupo
            </AccionAlMargen>
          )}
          {cerrar.error && <Falla>{mensajeDe(cerrar.error)}</Falla>}
          {reabrir.error && <Falla>{mensajeDe(reabrir.error)}</Falla>}
        </View>
      )}
    </Marco>
  )
}
