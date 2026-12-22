import {
  ErrorDeApi,
  useActor,
  useCerrarUnidad,
  useGrupo,
  usePersonasDelGrupo,
  useReabrirUnidad,
  useRegistrarPases,
  useUnidadesCerradas,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarUnidades } from '@gps/estructura/dominio'
import {
  nombreCompleto,
  type UnidadDelPase,
  unidadesDeLaMismaRama,
  validarPase,
} from '@gps/personas/dominio'
import { Link, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import {
  Accion,
  AccionAlMargen,
  BotonSecundario,
  CAMPO,
  Campo,
  Cargando,
  Casilla,
  ChipDeRama,
  Falla,
  Filtros,
  Marco,
  Nota,
  Titulo,
  Vacio,
  Volver,
} from '../../../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

function VaciarUnidad({
  grupoId,
  origen,
  unidades,
}: {
  grupoId: string
  origen: UnidadDelPase
  unidades: readonly UnidadDelPase[]
}) {
  const nomina = usePersonasDelGrupo(grupoId)
  const registrar = useRegistrarPases()
  const ahora = new Date()
  const [fecha, setFecha] = useState(aFechaDeCalendario(ahora))
  const [destinoId, setDestino] = useState('')
  const [omitidos, setOmitidos] = useState<readonly string[]>([])
  const destinos = unidadesDeLaMismaRama(origen, unidades)
  const destino = destinos.length === 1 ? (destinos[0]?.id ?? '') : destinoId
  const integrantes =
    nomina.data?.personas.filter(({ pertenencia }) => pertenencia.unidadId === origen.id) ?? []
  const beneficiarios = integrantes.filter(
    ({ pertenencia }) => pertenencia.categoria === 'beneficiario',
  )
  const elegidos = beneficiarios.filter(({ id }) => !omitidos.includes(id))
  const solicitudes = elegidos.map(({ id, pertenencia }) => {
    const pase = {
      personaId: id,
      unidadDeOrigenId: origen.id,
      unidadDestinoId: destino,
      categoria: 'beneficiario' as const,
    }
    const problema =
      destino &&
      validarPase(
        pase,
        { ...pertenencia, unidadId: pertenencia.unidadId ?? null },
        fecha,
        unidades,
        ahora,
      )[0]
    return { pase, problema }
  })
  const invalido = solicitudes.find(({ problema }) => problema)?.problema

  if (registrar.isSuccess) return <Nota>Pases registrados. Volvé a intentar cerrar la unidad.</Nota>
  if (nomina.isPending) return <Cargando>Consultando la nómina…</Cargando>
  if (nomina.error) return <Falla>{mensajeDe(nomina.error)}</Falla>

  return (
    <View className="mt-3 gap-3">
      {integrantes.length !== beneficiarios.length && (
        <Nota>Los dirigentes cambian de unidad desde su ficha.</Nota>
      )}
      {beneficiarios.length > 0 &&
        (destinos.length === 0 ? (
          <Nota>No hay otra unidad abierta de esta rama.</Nota>
        ) : (
          <>
            <Text className="text-sm font-semibold text-ink">
              Pasar a otra unidad de la misma rama
            </Text>
            <Filtros
              opciones={destinos.map(({ id, nombre }) => ({ id, etiqueta: nombre }))}
              valor={destino}
              onElegir={setDestino}
            />
            <Campo etiqueta="Fecha del pase">
              <TextInput
                className={CAMPO}
                accessibilityLabel="Fecha del pase"
                placeholder="aaaa-mm-dd"
                keyboardType="numbers-and-punctuation"
                value={fecha}
                onChangeText={setFecha}
              />
            </Campo>
            <View>
              {beneficiarios.map((persona) => (
                <Casilla
                  key={persona.id}
                  marcada={!omitidos.includes(persona.id)}
                  onCambiar={() =>
                    setOmitidos(
                      omitidos.includes(persona.id)
                        ? omitidos.filter((id) => id !== persona.id)
                        : [...omitidos, persona.id],
                    )
                  }
                >
                  <Text className="text-sm text-ink">{nombreCompleto(persona)}</Text>
                </Casilla>
              ))}
            </View>
            {invalido && <Falla>{invalido.mensaje}</Falla>}
            {registrar.error && <Falla>{mensajeDe(registrar.error)}</Falla>}
            <BotonSecundario
              disabled={!destino || !solicitudes.length || Boolean(invalido) || registrar.isPending}
              onPress={() =>
                registrar.mutate({ grupoId, fecha, pases: solicitudes.map(({ pase }) => pase) })
              }
            >
              {registrar.isPending ? 'Guardando…' : `Confirmar pase (${solicitudes.length})`}
            </BotonSecundario>
          </>
        ))}
    </View>
  )
}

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
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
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
                      Cerrar unidad
                    </AccionAlMargen>
                  </View>
                  {cerrar.error && cerrar.variables?.unidadId === unidad.id && (
                    <>
                      <Falla>{mensajeDe(cerrar.error)}</Falla>
                      {cerrar.error instanceof ErrorDeApi &&
                        cerrar.error.codigos.includes('UnidadConPersonas') && (
                          <VaciarUnidad grupoId={id} origen={unidad} unidades={grupo.unidades} />
                        )}
                    </>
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
