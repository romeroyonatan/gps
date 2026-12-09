import {
  type DatosDelActaFragment,
  type SedeDeSalidaInput,
  useEmitirActa,
  usePersonasDelGrupo,
} from '@gps/api'
import { candidatos } from '@gps/salidas/dominio'
import { useState } from 'react'
import { Bajar, BOTON_PRINCIPAL, BOTON_SECUNDARIO, CAMPO, Campo, Falla } from '../ui'

export function Actas({
  actas,
  edicion,
}: {
  actas: readonly DatosDelActaFragment[]
  edicion?: {
    ambito: 'evento' | 'permiso'
    recursoId: string
    sede?: SedeDeSalidaInput
    recorrido?: string | null
    grupoId?: string
    unidadIds?: readonly string[]
    presentes?: readonly string[]
  }
}) {
  const emitir = useEmitirActa()
  const [abierta, abrir] = useState(false)
  const [mudar, mudarSede] = useState(false)
  const [cambiar, cambiarRecorrido] = useState(false)
  const lista = usePersonasDelGrupo(edicion?.grupoId ?? '', !!edicion?.grupoId && abierta)
  const elegibles = candidatos(
    (lista.data?.personas ?? []).map((p) => ({
      ...p,
      pertenencia: { ...p.pertenencia, unidadId: p.pertenencia.unidadId ?? null },
    })),
    edicion?.unidadIds ?? [],
  ).filter((p) => !edicion?.presentes?.includes(p.id))
  if (!actas.length && !edicion) return null
  return (
    <section className="mt-4 space-y-3 border-t border-line pt-3">
      <h3 className="font-semibold">Actas de modificación</h3>
      {actas.map((acta) => (
        <div key={acta.id}>
          <Bajar href={`${acta.url}?descargar`}>
            Acta {acta.revision} · {acta.ambito === 'evento' ? 'Evento' : 'Grupo'} ·{' '}
            {acta.fecha.slice(0, 10)}
          </Bajar>
        </div>
      ))}
      {edicion && !abierta && (
        <button type="button" className={BOTON_SECUNDARIO} onClick={() => abrir(true)}>
          Nueva acta
        </button>
      )}
      {edicion && abierta && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            const valor = (clave: string) => String(form.get(clave) ?? '')
            emitir.mutate(
              {
                ambito: edicion.ambito,
                recursoId: edicion.recursoId,
                ...(mudar
                  ? {
                      sede: {
                        lugar: valor('lugar'),
                        direccion: valor('direccion'),
                        localidad: valor('localidad'),
                        provincia: valor('provincia'),
                      },
                    }
                  : {}),
                ...(cambiar ? { recorrido: valor('recorrido') } : {}),
                personaIds: form.getAll('personaId').map(String),
              },
              {
                onSuccess: () => {
                  abrir(false)
                  mudarSede(false)
                  cambiarRecorrido(false)
                },
              },
            )
          }}
        >
          {edicion.sede && (
            <label className="block">
              <input
                type="checkbox"
                checked={mudar}
                onChange={(e) => mudarSede(e.target.checked)}
              />{' '}
              Cambiar sede
            </label>
          )}
          {mudar &&
            edicion.sede &&
            (
              [
                ['lugar', 'Lugar'],
                ['direccion', 'Dirección'],
                ['localidad', 'Localidad'],
                ['provincia', 'Provincia'],
              ] as const
            ).map(([id, etiqueta]) => (
              <Campo key={id} etiqueta={etiqueta}>
                <input
                  required
                  name={id}
                  defaultValue={edicion.sede?.[id]}
                  className={`${CAMPO} h-12`}
                />
              </Campo>
            ))}
          <label className="block">
            <input
              type="checkbox"
              checked={cambiar}
              onChange={(e) => cambiarRecorrido(e.target.checked)}
            />{' '}
            Cambiar recorrido
          </label>
          {cambiar && (
            <Campo etiqueta="Nuevo recorrido">
              <textarea name="recorrido" defaultValue={edicion.recorrido ?? ''} className={CAMPO} />
            </Campo>
          )}
          {elegibles.length > 0 && (
            <fieldset>
              <legend>Incorporar a la nómina</legend>
              {elegibles.map((p) => (
                <label className="flex min-h-12 items-center gap-2" key={p.id}>
                  <input type="checkbox" name="personaId" value={p.id} /> {p.apellidos}, {p.nombres}
                </label>
              ))}
            </fieldset>
          )}
          {lista.error && <Falla>{lista.error.message}</Falla>}
          {emitir.error && <Falla>{emitir.error.message}</Falla>}
          <button type="submit" className={BOTON_PRINCIPAL} disabled={emitir.isPending}>
            Emitir acta
          </button>
          <button
            type="button"
            className={BOTON_SECUNDARIO}
            onClick={() => {
              abrir(false)
              emitir.reset()
              mudarSede(false)
              cambiarRecorrido(false)
            }}
          >
            Cancelar
          </button>
        </form>
      )}
    </section>
  )
}
