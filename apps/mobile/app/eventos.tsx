import {
  type EventosCompartidosQuery,
  useActor,
  useCrearEvento,
  useCrearPermisoDeEvento,
  useDistritos,
  useEventos,
  useGrupo,
  useParticipacionesDeEvento,
  usePermisos,
  useRegistrarAviso,
} from '@gps/api'
import { puedeAdministrarPermisosDelGrupo, puedeOrganizar } from '@gps/salidas/dominio'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Actas } from '../componentes/Actas'
import {
  Accion,
  Boton,
  BotonSecundario,
  CAMPO,
  Campo,
  Cargando,
  Chip,
  Falla,
  Marco,
  Titulo,
  Vacio,
  Volver,
} from '../src/ui'

type Evento = EventosCompartidosQuery['eventosCompartidos'][number]

function Ficha({
  evento,
  grupoId,
  organiza,
}: {
  evento: Evento
  grupoId?: string
  organiza: boolean
}) {
  const directorio = useDistritos()
  const consulta = useParticipacionesDeEvento(evento.id, grupoId, !!grupoId || organiza)
  const permisos = usePermisos(grupoId ?? '', !!grupoId)
  const aviso = useRegistrarAviso()
  const crear = useCrearPermisoDeEvento()
  const estados = consulta.data?.participacionesDeEvento ?? []
  const propio = estados.find((estado) => estado.grupoId === grupoId)
  const vinculados =
    permisos.data?.permisos.filter((uno) => propio && uno.participacionId === propio.id) ?? []
  const permiso = vinculados.find((uno) => uno.estado !== 'anulado') ?? vinculados[0]
  const grupos = directorio.data?.distritos.flatMap(({ grupos }) => grupos) ?? []
  const error = consulta.error ?? permisos.error ?? aviso.error ?? crear.error
  return (
    <View className="gap-2 rounded-lg border border-line p-4">
      <Text className="text-lg font-semibold text-ink">{evento.nombre}</Text>
      <Text className="text-sm text-ink-muted">
        {evento.distritoId ? 'Evento distrital' : 'Evento diocesano'} · {evento.desde} a{' '}
        {evento.hasta}
      </Text>
      <Text className="text-sm text-ink">
        {evento.lugar} · {evento.direccion}, {evento.localidad}, {evento.provincia}
      </Text>
      <Text className="text-sm text-ink">
        Responsable del evento: {evento.responsableGeneral} · {evento.telefono}
      </Text>
      {evento.recorrido && <Text className="text-sm text-ink">Recorrido: {evento.recorrido}</Text>}
      {grupoId && consulta.isSuccess && (
        <>
          <View className="flex-row flex-wrap gap-2">
            <Chip tono={propio?.va ? 'ok' : 'neutro'}>
              {propio?.va ? 'Avisó que va' : 'No participa'}
            </Chip>
            <Chip tono={propio?.permisoFirmado ? 'ok' : 'neutro'}>
              {propio?.permisoFirmado ? 'Permiso firmado' : 'Sin permiso firmado'}
            </Chip>
          </View>
          <BotonSecundario
            disabled={aviso.isPending}
            onPress={() => aviso.mutate({ eventoId: evento.id, grupoId, va: !propio?.va })}
          >
            {propio?.va ? 'Retirar aviso' : 'Avisar que vamos'}
          </BotonSecundario>
          {permiso ? (
            <Accion href={`/grupos/${grupoId}/salidas/${permiso.id}`}>Ver permiso</Accion>
          ) : (
            propio?.va &&
            permisos.isSuccess && (
              <Boton
                disabled={crear.isPending}
                onPress={() =>
                  crear.mutate(
                    { grupoId, participacionId: propio.id },
                    {
                      onSuccess: ({ crearPermisoDeEvento }) =>
                        router.push(`/grupos/${grupoId}/salidas/${crearPermisoDeEvento.id}`),
                    },
                  )
                }
              >
                Preparar permiso
              </Boton>
            )
          )}
        </>
      )}
      {organiza && !grupoId && consulta.isSuccess && (
        <View className="gap-1 border-t border-line pt-2">
          <Text className="text-sm font-semibold text-ink">Participación de los grupos</Text>
          {estados.length === 0 && (
            <Text className="text-sm text-ink-muted">Todavía no hay avisos.</Text>
          )}
          {estados.map((estado) => (
            <Text key={estado.id} className="text-sm text-ink">
              {grupos.find(({ id }) => id === estado.grupoId)?.nombre ?? estado.grupoId}:{' '}
              {estado.va ? 'Avisó que va' : 'No participa'} ·{' '}
              {estado.permisoFirmado ? 'Permiso firmado' : 'Sin permiso firmado'}
            </Text>
          ))}
        </View>
      )}
      <Actas
        actas={evento.actas}
        {...(organiza
          ? {
              edicion: {
                ambito: 'evento',
                recursoId: evento.id,
                sede: evento,
                recorrido: evento.recorrido ?? null,
              },
            }
          : {})}
      />
      {error && <Falla>{error.message}</Falla>}
    </View>
  )
}

const CAMPOS = [
  ['nombre', 'Nombre'],
  ['lugar', 'Lugar'],
  ['direccion', 'Dirección'],
  ['localidad', 'Localidad'],
  ['provincia', 'Provincia'],
  ['telefono', 'Teléfono'],
  ['responsableGeneral', 'Responsable del evento'],
  ['desde', 'Desde (aaaa-mm-dd)'],
  ['hasta', 'Hasta (aaaa-mm-dd)'],
  ['recorrido', 'Recorrido (opcional)'],
] as const

type CampoDeEvento = (typeof CAMPOS)[number][0]

export default function Pantalla() {
  const { id: grupoId } = useLocalSearchParams<{ id?: string }>()
  const actor = useActor()
  const { distrito } = useGrupo(grupoId ?? '')
  const directorio = useDistritos()
  const consulta = useEventos()
  const crear = useCrearEvento()
  const [ambito, elegirAmbito] = useState<string | undefined>()
  const [datos, cargar] = useState<Partial<Record<CampoDeEvento, string>>>({})
  const ambitos = [{ id: '', zona: 'Diócesis' }, ...(directorio.data?.distritos ?? [])].filter(
    ({ id }) => actor && puedeOrganizar(actor, id || null),
  )
  const administra = !!grupoId && !!actor && puedeAdministrarPermisosDelGrupo(actor, grupoId)
  const visibles = (consulta.data?.eventosCompartidos ?? []).filter(
    (evento) => !grupoId || evento.distritoId === null || evento.distritoId === distrito?.id,
  )
  const valor = (clave: CampoDeEvento) => datos[clave] ?? ''
  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      {grupoId && <Volver href={`/grupos/${grupoId}/mas`}>Más</Volver>}
      <Titulo>{ambito === undefined ? 'Eventos' : 'Nuevo evento'}</Titulo>
      {ambito !== undefined ? (
        <View className="mt-4 gap-3">
          <Text className="text-sm text-ink">{ambitos.find(({ id }) => id === ambito)?.zona}</Text>
          {CAMPOS.map(([id, etiqueta]) => (
            <Campo key={id} etiqueta={etiqueta}>
              <TextInput
                accessibilityLabel={etiqueta}
                className={CAMPO}
                value={valor(id)}
                onChangeText={(texto) => cargar((anteriores) => ({ ...anteriores, [id]: texto }))}
              />
            </Campo>
          ))}
          {crear.error && <Falla>{crear.error.message}</Falla>}
          <Boton
            disabled={crear.isPending}
            onPress={() =>
              crear.mutate(
                {
                  distritoId: ambito || null,
                  nombre: valor('nombre'),
                  sede: {
                    lugar: valor('lugar'),
                    direccion: valor('direccion'),
                    localidad: valor('localidad'),
                    provincia: valor('provincia'),
                  },
                  telefono: valor('telefono'),
                  responsableGeneral: valor('responsableGeneral'),
                  desde: valor('desde'),
                  hasta: valor('hasta'),
                  recorrido: valor('recorrido'),
                },
                { onSuccess: () => elegirAmbito(undefined) },
              )
            }
          >
            Crear evento
          </Boton>
          <BotonSecundario onPress={() => elegirAmbito(undefined)}>
            Volver a eventos
          </BotonSecundario>
        </View>
      ) : (
        <View className="mt-4 gap-3">
          {!grupoId &&
            ambitos.map(({ id, zona }) => (
              <BotonSecundario
                key={id}
                onPress={() => {
                  crear.reset()
                  cargar({})
                  elegirAmbito(id)
                }}
              >
                Nuevo evento · {zona}
              </BotonSecundario>
            ))}
          {consulta.isPending && <Cargando>Consultando eventos…</Cargando>}
          {consulta.error && <Falla>{consulta.error.message}</Falla>}
          {consulta.isSuccess && visibles.length === 0 && (
            <Vacio>No hay eventos para mostrar.</Vacio>
          )}
          {visibles.map((evento) => (
            <Ficha
              key={evento.id}
              evento={evento}
              {...(administra ? { grupoId } : {})}
              organiza={!grupoId && !!actor && puedeOrganizar(actor, evento.distritoId ?? null)}
            />
          ))}
        </View>
      )}
    </Marco>
  )
}
