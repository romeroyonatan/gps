import {
  ErrorDeApi,
  useActor,
  useCerrarUnidad,
  useGrupo,
  useReabrirUnidad,
  useUnidadesCerradas,
} from '@gps/api'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import { Link, useLocalSearchParams } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import {
  Accion,
  AccionAlMargen,
  BotonSecundario,
  Cargando,
  ChipDeRama,
  Falla,
  Marco,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../../../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export default function Pantalla() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const actor = useActor()
  const puede = actor !== null && puedeAdministrarUnidades(actor, id)
  const { grupo, isPending: grupoPendiente, error: errorDelGrupo } = useGrupo(id)
  const cerradas = useUnidadesCerradas(id, puede)
  const cerrar = useCerrarUnidad()
  const reabrir = useReabrirUnidad()
  const errorDeConsulta = errorDelGrupo ?? cerradas.error

  return (
    <Marco>
      <Volver href={`/grupos/${id}/mas`}>Más</Volver>
      <Titulo acompaña="Cada unidad conserva su historia. Una cerrada se reabre; su nombre no se reutiliza.">
        Unidades
      </Titulo>

      {!puede && (
        <Nota>Sólo la jefatura o la Secretaría del grupo pueden administrar sus unidades.</Nota>
      )}
      {grupoPendiente && <Cargando>Consultando el grupo…</Cargando>}
      {errorDeConsulta && (
        <Falla>No se pudieron consultar las unidades: {mensajeDe(errorDeConsulta)}</Falla>
      )}
      {!grupo && !grupoPendiente && !errorDeConsulta && (
        <Vacio>No hay ningún grupo abierto con esa dirección.</Vacio>
      )}

      {puede && grupo && (
        <>
          <View className="mt-5">
            <Accion href={`/grupos/${id}/unidades/nueva`}>Abrir una unidad</Accion>
          </View>
          <View className="mt-5">
            <Text className="text-lg font-bold text-ink">Abiertas</Text>
            {grupo.unidades.length === 0 ? (
              <Vacio>El grupo todavía no tiene unidades abiertas.</Vacio>
            ) : (
              grupo.unidades.map((unidad) => (
                <View key={unidad.id} className="border-b border-line py-3">
                  <View className="flex-row items-center gap-2">
                    <ChipDeRama rama={unidad.rama} />
                    <Text className="flex-1 font-semibold text-ink">
                      {unidad.nombreParaMostrar}
                    </Text>
                  </View>
                  <View className="mt-2 flex-row items-center gap-3">
                    <Link href={`/grupos/${id}/unidades/renombrar/${unidad.id}`} asChild>
                      <Pressable className="min-h-12 justify-center rounded-lg border border-line-strong px-3.5">
                        <Text className="text-sm font-semibold text-ink">Renombrar</Text>
                      </Pressable>
                    </Link>
                    <AccionAlMargen
                      onPress={() => cerrar.mutate({ grupoId: id, unidadId: unidad.id })}
                      disabled={cerrar.isPending}
                    >
                      Cerrar
                    </AccionAlMargen>
                  </View>
                  {cerrar.error && cerrar.variables?.unidadId === unidad.id && (
                    <Falla>{mensajeDe(cerrar.error)}</Falla>
                  )}
                </View>
              ))
            )}
          </View>

          <View className="mt-5 border-t border-line pt-4">
            <Text className="text-lg font-bold text-ink">Históricas</Text>
            {cerradas.isPending ? (
              <Cargando>Consultando las unidades cerradas…</Cargando>
            ) : cerradas.error ? null : (cerradas.data?.unidadesCerradas.length ?? 0) === 0 ? (
              <Vacio>No hay unidades cerradas para reabrir.</Vacio>
            ) : (
              cerradas.data?.unidadesCerradas.map((unidad) => (
                <View key={unidad.id} className="border-b border-line">
                  <View className="min-h-14 flex-row items-center gap-3 py-2">
                    <ChipDeRama rama={unidad.rama} />
                    <Text className="min-w-0 flex-1 font-semibold text-ink">
                      {unidad.nombreParaMostrar}
                    </Text>
                    <BotonSecundario
                      onPress={() => reabrir.mutate({ unidadId: unidad.id })}
                      disabled={reabrir.isPending}
                    >
                      Reabrir
                    </BotonSecundario>
                  </View>
                  {reabrir.error && reabrir.variables?.unidadId === unidad.id && (
                    <Falla>{mensajeDe(reabrir.error)}</Falla>
                  )}
                </View>
              ))
            )}
          </View>
        </>
      )}
    </Marco>
  )
}
