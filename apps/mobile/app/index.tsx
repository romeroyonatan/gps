import {
  ErrorDeApi,
  type Grupo as GrupoDelDirectorio,
  useAlcance,
  useDistritos,
  useJefesDeGrupos,
  useVersion,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { puedeAdministrarEstructura } from '@gps/estructura/dominio'
import { puedeVerPersonasDelGrupo } from '@gps/personas/dominio'
import { Link } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import {
  Accion,
  BotonSecundario,
  CAMPO,
  Cargando,
  Chevron,
  ChipDeRama,
  Falla,
  Marco,
  Titulo,
  Vacio,
} from '../src/ui'

const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

function Grupo(props: {
  grupo: GrupoDelDirectorio
  jefes: readonly string[]
  jefaturaConsultada: boolean
  seAbre: boolean
  administra: boolean
}) {
  const contenido = (
    <>
      <View className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-3">
        <Text className="text-sm font-bold text-ink">{props.grupo.numero}</Text>
      </View>
      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={`text-base font-semibold ${props.seAbre ? 'text-ink' : 'text-ink-muted'}`}
        >
          {props.grupo.nombre}
          {props.grupo.cerrado && <Text className="text-label font-medium"> · Cerrado</Text>}
        </Text>
        <Text numberOfLines={1} className="mt-0.5 text-label text-ink-muted">
          {props.jefes.length > 0 ? props.jefes.join(' · ') : 'Sin jefatura registrada'}
        </Text>
        {props.grupo.unidades.length === 0 ? (
          <Text className="mt-1.5 text-label text-ink-faint">Todavía no abrió ninguna unidad</Text>
        ) : (
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {props.grupo.unidades.map((unidad) => (
              <ChipDeRama key={unidad.id} rama={unidad.rama} />
            ))}
          </View>
        )}
      </View>
      {props.seAbre && <Chevron />}
    </>
  )
  const clase = 'min-h-[72px] flex-row items-center gap-3 border-t border-line px-4 py-2.5'

  return (
    <View>
      {props.seAbre ? (
        <Link href={`/grupos/${props.grupo.id}`} asChild>
          <Pressable className={`${clase} active:bg-surface-3`}>{contenido}</Pressable>
        </Link>
      ) : (
        <View className={clase}>{contenido}</View>
      )}
      {props.administra && (
        <View className="flex-row flex-wrap gap-2 border-t border-line px-4 py-2">
          <Link href={`/estructura/grupos/${props.grupo.id}/administrar`} asChild>
            <Pressable className="min-h-12 justify-center rounded-lg border border-line-strong px-3.5">
              <Text className="text-sm font-semibold text-ink">Administrar grupo</Text>
            </Pressable>
          </Link>
          {!props.grupo.cerrado && props.jefaturaConsultada && props.jefes.length === 0 && (
            <Link href={`/grupos/${props.grupo.id}/puesta-en-marcha`} asChild>
              <Pressable className="min-h-12 justify-center rounded-lg border border-line-strong px-3.5">
                <Text className="text-sm font-semibold text-ink">Poner en marcha</Text>
              </Pressable>
            </Link>
          )}
        </View>
      )}
    </View>
  )
}

function coincide(texto: string, busqueda: string) {
  return texto.toLowerCase().includes(busqueda)
}

export default function Pantalla() {
  const alcance = useAlcance()
  const administra = alcance !== null && puedeAdministrarEstructura(alcance.actor)
  const { data, isPending, error } = useDistritos(administra)
  const version = useVersion()
  const [busqueda, setBusqueda] = useState('')
  const [cerrados, setCerrados] = useState<Record<string, boolean>>({})
  const distritos = data?.distritos ?? []
  const jefes = useJefesDeGrupos(
    distritos.flatMap((distrito) =>
      distrito.grupos.filter((grupo) => !grupo.cerrado).map((grupo) => grupo.id),
    ),
    aFechaDeCalendario(new Date()),
  )
  const porGrupo = new Map<string, string[]>()
  for (const jefe of jefes.data?.jefesDeGrupos ?? []) {
    const suyos = porGrupo.get(jefe.grupoId) ?? []
    suyos.push(`${jefe.nombres} ${jefe.apellidos}`)
    porGrupo.set(jefe.grupoId, suyos)
  }

  const filtro = busqueda.trim().toLowerCase()
  const filtrados = distritos.map((distrito) => ({
    ...distrito,
    abierto: filtro !== '' || !cerrados[distrito.id],
    encontrados: distrito.grupos.filter(
      (grupo) =>
        filtro === '' ||
        String(grupo.numero).includes(filtro) ||
        coincide(grupo.nombre, filtro) ||
        coincide(distrito.zona, filtro) ||
        (porGrupo.get(grupo.id) ?? []).some((jefe) => coincide(jefe, filtro)),
    ),
  }))
  const abiertos = distritos.filter((distrito) => !distrito.cerrado)
  const totalGrupos = abiertos.reduce(
    (cuenta, distrito) => cuenta + distrito.grupos.filter((grupo) => !grupo.cerrado).length,
    0,
  )
  const algunoAbierto = distritos.some((distrito) => !cerrados[distrito.id])
  const sinResultados =
    filtro !== '' && filtrados.every((distrito) => distrito.encontrados.length === 0)

  return (
    <Marco keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Titulo enlace={{ texto: 'Tesorería', href: '/tesoreria' }}>Estructura</Titulo>
      <Accion href="/eventos">Eventos</Accion>
      {administra && (
        <Link href="/estructura/distritos/nuevo" asChild>
          <Pressable className="mt-3 min-h-12 items-center justify-center rounded-lg border border-line-strong px-3.5">
            <Text className="text-sm font-semibold text-ink">Crear distrito</Text>
          </Pressable>
        </Link>
      )}
      {isPending && <Cargando>Consultando la estructura…</Cargando>}
      {error && <Falla>No se pudo consultar la estructura: {mensajeDe(error)}</Falla>}
      {data?.distritos.length === 0 && <Vacio>No hay distritos cargados todavía.</Vacio>}
      {jefes.error && <Falla>No se pudo consultar la jefatura: {mensajeDe(jefes.error)}</Falla>}

      {distritos.length > 0 && (
        <>
          <View className="mt-5 flex-row items-end gap-7">
            <View>
              <Text className="text-2xl font-bold text-ink">{abiertos.length}</Text>
              <Text className="mt-1 text-label text-ink-muted">distritos abiertos</Text>
            </View>
            <View>
              <Text className="text-2xl font-bold text-ink">{totalGrupos}</Text>
              <Text className="mt-1 text-label text-ink-muted">grupos abiertos</Text>
            </View>
          </View>

          <View className="mt-4 gap-2">
            <TextInput
              accessibilityLabel="Buscar en la estructura"
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar grupo, número, zona o jefatura"
              className={CAMPO}
            />
            <BotonSecundario
              onPress={() =>
                setCerrados(
                  Object.fromEntries(distritos.map((distrito) => [distrito.id, algunoAbierto])),
                )
              }
            >
              {algunoAbierto ? 'Contraer todo' : 'Expandir todo'}
            </BotonSecundario>
          </View>

          {sinResultados && <Vacio>Ningún grupo coincide. Probá con el número o la zona.</Vacio>}

          <View className="mt-4 overflow-hidden rounded-xl border border-line-strong">
            {filtrados.map((distrito) => (
              <View key={distrito.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: distrito.abierto }}
                  onPress={() =>
                    setCerrados((previos) => ({ ...previos, [distrito.id]: !previos[distrito.id] }))
                  }
                  className="min-h-16 flex-row items-center gap-3 bg-surface-3 px-4 py-2.5"
                >
                  <Chevron abierto={distrito.abierto} className="text-ink-muted" />
                  <View className="min-w-0 flex-1">
                    <Text className="text-lg font-bold text-ink">
                      Distrito {distrito.numero}
                      {distrito.cerrado && (
                        <Text className="text-label font-medium"> · Cerrado</Text>
                      )}
                    </Text>
                    <Text numberOfLines={1} className="text-sm text-ink-muted">
                      {distrito.zona}
                    </Text>
                  </View>
                  <Text className="shrink-0 text-sm text-ink-muted">
                    {filtro === ''
                      ? `${distrito.grupos.length} grupos`
                      : `${distrito.encontrados.length} de ${distrito.grupos.length}`}
                  </Text>
                </Pressable>
                {administra && (
                  <View className="flex-row flex-wrap gap-2 border-t border-line px-4 py-2">
                    <Link href={`/estructura/distritos/${distrito.id}/administrar`} asChild>
                      <Pressable className="min-h-12 justify-center rounded-lg border border-line-strong px-3.5">
                        <Text className="text-sm font-semibold text-ink">Administrar distrito</Text>
                      </Pressable>
                    </Link>
                    {!distrito.cerrado && (
                      <Link href={`/estructura/distritos/${distrito.id}/grupos/nuevo`} asChild>
                        <Pressable className="min-h-12 justify-center rounded-lg bg-accent px-3.5">
                          <Text className="text-sm font-semibold text-accent-ink">Crear grupo</Text>
                        </Pressable>
                      </Link>
                    )}
                  </View>
                )}
                {distrito.abierto &&
                  (distrito.encontrados.length === 0 ? (
                    <Text className="border-t border-line px-4 py-3.5 text-sm text-ink-muted">
                      Sin coincidencias en este distrito.
                    </Text>
                  ) : (
                    distrito.encontrados.map((grupo) => (
                      <Grupo
                        key={grupo.id}
                        grupo={grupo}
                        jefes={porGrupo.get(grupo.id) ?? []}
                        jefaturaConsultada={jefes.isSuccess}
                        seAbre={alcance !== null && puedeVerPersonasDelGrupo(alcance, grupo.id)}
                        administra={administra}
                      />
                    ))
                  ))}
              </View>
            ))}
          </View>
        </>
      )}

      {version.data && (
        <Text className="mt-10 text-xs text-ink-faint">
          v{version.data.version.numero} · {version.data.version.entorno} ·{' '}
          {version.data.version.modulos.join(', ')}
        </Text>
      )}
    </Marco>
  )
}
