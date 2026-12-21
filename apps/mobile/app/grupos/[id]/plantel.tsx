import {
  useActor,
  useAsignarCargo,
  useIntegrarEquipo,
  usePersonasDelGrupo,
  useRevocarCargo,
  useRevocarIntegranteDeEquipo,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { estaVigente, nombreCompleto, puedeAdministrarPlantelDeGrupo } from '@gps/personas/dominio'
import { useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { EnlaceDeActivacion } from '../../../componentes/EnlaceDeActivacion'
import {
  AccionAlMargen,
  Cargando,
  Etiqueta,
  Falla,
  Marco,
  Nota,
  Titulo,
  Volver,
} from '../../../src/ui'

/** Lo que esta pantalla administra: la jefatura del grupo y su Secretaría.
 *  Son los dos vínculos que conceden acceso, que son los que hay que poder
 *  cambiar en el día. */
const JEFATURA = 'jefeDeGrupo'
const SECRETARIA = 'secretaria'

/** El cliente generado deja `hasta` como opcional; `estaVigente` quiere el
 *  null explícito. Las dos puntas inclusivas, como siempre. */
const vigente = (periodo: { desde: string; hasta?: string | null }, ahora: Date) =>
  estaVigente({ desde: periodo.desde, hasta: periodo.hasta ?? null }, ahora)

export default function Pantalla() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data, isPending, error } = usePersonasDelGrupo(id)
  const actor = useActor()
  const asignar = useAsignarCargo()
  const revocarCargo = useRevocarCargo()
  const integrar = useIntegrarEquipo()
  const revocarEquipo = useRevocarIntegranteDeEquipo()

  // El hoy de quien mira la pantalla, no el del servidor.
  const ahora = new Date()
  const hoy = aFechaDeCalendario(ahora)
  // La misma función pura que aplica el servidor, con el mismo actor: la
  // pantalla no puede ofrecer algo que el servidor después rechace.
  const puede = actor !== null && puedeAdministrarPlantelDeGrupo(actor, id)

  const adultos = (data?.personas ?? []).filter(
    (persona) => persona.pertenencia.categoria !== 'beneficiario',
  )

  return (
    <Marco>
      <Volver href={`/grupos/${id}/mas`}>Más</Volver>
      <Titulo acompaña="Quién administra este grupo. Los cargos y los equipos son lo que da acceso: al sacarlos, se pierde en el pedido siguiente.">
        Plantel
      </Titulo>

      {isPending && <Cargando>Consultando el plantel…</Cargando>}
      {error && <Falla>No se pudo consultar el plantel: {error.message}</Falla>}

      {!puede && !isPending && (
        <Nota>
          Podés ver el plantel, pero no cambiarlo: eso lo hace la jefatura o la Secretaría de este
          grupo.
        </Nota>
      )}

      <View className="mt-4">
        {adultos.map((persona) => {
          const jefatura = persona.cargos.find(
            (cargo) => cargo.cargo === JEFATURA && vigente(cargo, ahora),
          )
          // Puede integrar además un equipo diocesano: sólo Secretaría de
          // grupo concede el vínculo que esta pantalla administra.
          const secretaria = persona.equipos.find(
            (equipo) => equipo.tipo === SECRETARIA && vigente(equipo, ahora),
          )

          return (
            <View key={persona.id} className="border-b border-line py-3">
              <Text className="text-sm font-semibold text-ink">{nombreCompleto(persona)}</Text>

              <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
                {jefatura && (
                  <Etiqueta
                    onQuitar={
                      puede ? () => revocarCargo.mutate({ cargoId: jefatura.id }) : undefined
                    }
                    quitando={revocarCargo.isPending}
                  >
                    Jefatura
                  </Etiqueta>
                )}
                {secretaria && (
                  <Etiqueta
                    onQuitar={
                      puede
                        ? () => revocarEquipo.mutate({ integranteId: secretaria.id })
                        : undefined
                    }
                    quitando={revocarEquipo.isPending}
                  >
                    Secretaría
                  </Etiqueta>
                )}

                {puede && !jefatura && (
                  <AccionAlMargen
                    disabled={asignar.isPending}
                    onPress={() =>
                      asignar.mutate({
                        personaId: persona.id,
                        cargo: JEFATURA,
                        ambitoId: id,
                        desde: hoy,
                      })
                    }
                  >
                    + Jefatura
                  </AccionAlMargen>
                )}
                {puede && !secretaria && (
                  <AccionAlMargen
                    disabled={integrar.isPending}
                    onPress={() =>
                      integrar.mutate({
                        personaId: persona.id,
                        tipo: SECRETARIA,
                        ambitoId: id,
                        desde: hoy,
                      })
                    }
                  >
                    + Secretaría
                  </AccionAlMargen>
                )}
              </View>

              {puede && <EnlaceDeActivacion personaId={persona.id} nombre={persona.nombres} />}
            </View>
          )
        })}
      </View>

      {[asignar.error, revocarCargo.error, integrar.error, revocarEquipo.error]
        .filter((problema) => problema !== null)
        .map((problema) => (
          <Falla key={problema.message}>{problema.message}</Falla>
        ))}
    </Marco>
  )
}
