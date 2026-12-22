import {
  ErrorDeApi,
  useBuscarPorDocumento,
  useCrearPersona,
  useReincorporarPersona,
} from '@gps/api'
import { aFechaDeCalendario } from '@gps/core/fechas'
import { ramaParaEdad } from '@gps/estructura/dominio'
import {
  CATEGORIAS,
  type Categoria,
  calcularEdad,
  type DatosDeIngreso,
  type DatosDePersona,
  nombreCompleto,
  normalizarNumero,
  type Problema,
  validarDocumento,
  validarIngreso,
  validarPersona,
} from '@gps/personas/dominio'
import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { Boton, BotonSecundario, CAMPO, Campo, Falla, Filtros, Nota } from '../src/ui'
import { DatosPersonales, Documento } from './DatosPersonales'
import { Cargos, type UnidadAbierta, Unidades } from './Vinculos'

const VACIO: DatosDePersona = {
  tipoDeDocumento: 'dni',
  numeroDeDocumento: '',
  nombres: '',
  apellidos: '',
  fechaDeNacimiento: '',
  domicilio: '',
  telefonoDeContacto: '',
}
const mensajeDe = (error: Error) =>
  error instanceof ErrorDeApi ? error.errores.join(' ') : error.message

export function AltaDePersona({
  grupoId,
  unidadesAbiertas,
  alGuardar,
}: {
  grupoId: string
  unidadesAbiertas: readonly UnidadAbierta[]
  alGuardar?: () => void
}) {
  const alta = useCrearPersona()
  const buscar = useBuscarPorDocumento()
  const reincorporar = useReincorporarPersona()
  const hoy = new Date()
  const fecha = aFechaDeCalendario(hoy)
  const [datos, setDatos] = useState<DatosDePersona>(VACIO)
  const [categoria, setCategoria] = useState<Categoria>('beneficiario')
  const [unidadElegida, setUnidadElegida] = useState<string | null>(null)
  const [desde, setDesde] = useState(fecha)
  const [cargos, setCargos] = useState<DatosDeIngreso['cargos']>([])
  const [problemas, setProblemas] = useState<readonly Problema[]>([])
  const [problemaDocumento, setProblemaDocumento] = useState<string>()
  const problemaDe = (campo: Problema['campo']) => problemas.find((p) => p.campo === campo)?.mensaje

  const numero = normalizarNumero(datos.numeroDeDocumento)
  const actual =
    buscar.variables?.tipoDeDocumento === datos.tipoDeDocumento &&
    buscar.variables?.numeroDeDocumento === numero
  const consultado = actual && buscar.isSuccess
  const ficha = consultado ? buscar.data?.personaPorDocumento : null
  const guardando = alta.isPending || reincorporar.isPending
  const esAdherente = categoria === 'adherente'
  const edad = datos.fechaDeNacimiento ? calcularEdad(datos.fechaDeNacimiento, hoy) : -1
  const rama = edad >= 0 ? ramaParaEdad(edad) : undefined
  const sugerida = unidadesAbiertas.find((unidad) => unidad.rama === rama?.id)
  const unidadId = esAdherente ? null : (unidadElegida ?? sugerida?.id ?? null)

  function buscarDocumento(automatico = false) {
    const problema = validarDocumento(datos.tipoDeDocumento, numero)
    if (!automatico) setProblemaDocumento(problema?.mensaje)
    if (problema || (actual && (buscar.isPending || buscar.isSuccess || automatico))) return
    buscar.mutate({ tipoDeDocumento: datos.tipoDeDocumento, numeroDeDocumento: numero })
  }

  function cambiarDocumento(nuevos: DatosDePersona) {
    setDatos(nuevos)
    setProblemaDocumento(undefined)
    if (
      nuevos.tipoDeDocumento !== datos.tipoDeDocumento ||
      normalizarNumero(nuevos.numeroDeDocumento) !== numero
    ) {
      setProblemas([])
      alta.reset()
      reincorporar.reset()
    }
  }

  const categorias = (
    <Campo etiqueta="Categoría">
      <Filtros
        opciones={CATEGORIAS.map(({ id, nombre }) => ({ id, etiqueta: nombre }))}
        valor={categoria}
        onElegir={setCategoria}
      />
    </Campo>
  )

  function enviar() {
    if (!consultado || ficha?.grupo) return
    if (ficha) {
      const destino = { grupoId, categoria, unidadId: esAdherente ? null : unidadElegida }
      const encontrados = validarIngreso(
        { ...destino, desde: fecha, cargos: [] },
        unidadesAbiertas,
        hoy,
      )
      setProblemas(encontrados)
      if (!encontrados.length)
        reincorporar.mutate({ ...destino, personaId: ficha.id }, { onSuccess: alGuardar })
      return
    }
    const ingreso = { grupoId, categoria, unidadId, desde, cargos }
    const encontrados = [
      ...validarPersona(datos, hoy),
      ...validarIngreso(ingreso, unidadesAbiertas, hoy),
    ]
    setProblemas(encontrados)
    if (encontrados.length > 0) return
    alta.mutate(
      { datos, ingreso: { ...ingreso, cargos: [...cargos] } },
      {
        onSuccess: alGuardar,
        onError: (error) => {
          if (
            error instanceof ErrorDeApi &&
            error.codigos.some((codigo) => codigo.startsWith('DOCUMENTO_'))
          ) {
            buscar.mutate({ tipoDeDocumento: datos.tipoDeDocumento, numeroDeDocumento: numero })
          }
        },
      },
    )
  }

  return (
    <View className="mt-6 gap-5">
      <Documento
        datos={datos}
        onCambiar={cambiarDocumento}
        problema={problemaDocumento}
        onBlur={() => buscarDocumento(true)}
        disabled={guardando}
      />
      {!consultado && (
        <BotonSecundario onPress={() => buscarDocumento()} disabled={buscar.isPending}>
          {buscar.isPending ? 'Buscando…' : 'Buscar documento'}
        </BotonSecundario>
      )}
      {actual && buscar.error && <Falla>{mensajeDe(buscar.error)}</Falla>}
      {ficha?.grupo && (
        <Nota>
          {nombreCompleto(ficha)}.{' '}
          {ficha.grupo.id === grupoId
            ? 'Ya pertenece a este grupo.'
            : `Pertenece a ${ficha.grupo.nombre}. Corresponde pedir un pase entre grupos.`}
        </Nota>
      )}
      {ficha && !ficha.grupo && (
        <>
          <Nota>
            {nombreCompleto(ficha)} no tiene grupo vigente. Podés reincorporar a esta persona usando
            su ficha.
          </Nota>
          {categorias}
          {!esAdherente && (
            <Unidades
              unidades={unidadesAbiertas}
              elegida={unidadElegida}
              onElegir={setUnidadElegida}
              problema={problemaDe('unidad')}
            />
          )}
          {reincorporar.error && <Falla>{mensajeDe(reincorporar.error)}</Falla>}
          <Boton onPress={enviar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Reincorporar'}
          </Boton>
        </>
      )}
      {consultado && !ficha && (
        <>
          <DatosPersonales
            datos={datos}
            onCambiar={setDatos}
            problemaDe={problemaDe}
            sinDocumento
            alCambiarLaFecha={() => setUnidadElegida(null)}
          >
            {!esAdherente && (
              <Unidades
                unidades={unidadesAbiertas}
                elegida={unidadId}
                onElegir={setUnidadElegida}
                problema={problemaDe('unidad')}
              />
            )}
          </DatosPersonales>
          {categorias}
          <Campo etiqueta="Pertenece al grupo desde" problema={problemaDe('desde')}>
            <TextInput
              className={CAMPO}
              placeholder="aaaa-mm-dd"
              keyboardType="numbers-and-punctuation"
              value={desde}
              onChangeText={setDesde}
            />
          </Campo>
          <Cargos elegidos={cargos} onCambiar={setCargos} problema={problemaDe('cargos')} />
          <Text className="border-t border-line pt-4 text-sm text-ink-muted">
            Se registra la pertenencia. No afilia: la afiliación se cobra en la próxima declaración
            de nómina.
          </Text>
          {alta.error && <Falla>{mensajeDe(alta.error)}</Falla>}
          <Boton onPress={enviar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar persona'}
          </Boton>
        </>
      )}
    </View>
  )
}
