import {
  type DatosDePersona,
  type Problema,
  TIPOS_DE_DOCUMENTO,
  type TipoDeDocumento,
} from '@gps/personas/dominio'
import type { ReactNode } from 'react'
import { TextInput, View } from 'react-native'
import { CAMPO, Campo, Filtros } from '../src/ui'

export function Documento(props: {
  datos: DatosDePersona
  onCambiar: (datos: DatosDePersona) => void
  problema?: string
  onBlur?: () => void
  disabled?: boolean
}) {
  const { datos, onCambiar } = props
  return (
    <View className="gap-2">
      <Campo etiqueta="Tipo de documento">
        <Filtros
          opciones={TIPOS_DE_DOCUMENTO.map(({ id, nombre }) => ({ id, etiqueta: nombre }))}
          valor={datos.tipoDeDocumento}
          deshabilitado={props.disabled}
          onElegir={(tipo: TipoDeDocumento) => onCambiar({ ...datos, tipoDeDocumento: tipo })}
        />
      </Campo>
      <Campo etiqueta="Número de documento" problema={props.problema}>
        <TextInput
          className={CAMPO}
          accessibilityLabel="Número de documento"
          editable={!props.disabled}
          keyboardType={datos.tipoDeDocumento === 'dni' ? 'number-pad' : 'default'}
          autoCapitalize="characters"
          value={datos.numeroDeDocumento}
          onChangeText={(numeroDeDocumento) => onCambiar({ ...datos, numeroDeDocumento })}
          onBlur={props.onBlur}
        />
      </Campo>
    </View>
  )
}

/** Los datos personales de alguien, en el mismo orden y con los mismos
 *  controles en el alta y en la corrección. Es la gemela de
 *  `apps/web/src/pantallas/DatosPersonales.tsx`: mismos campos, mismo orden,
 *  otro markup.
 *
 *  No trae botón ni sabe guardar: cada pantalla pone el suyo, porque una da de
 *  alta y la otra corrige. */
export function DatosPersonales(props: {
  datos: DatosDePersona
  onCambiar: (datos: DatosDePersona) => void
  problemaDe: (campo: Problema['campo']) => string | undefined
  sinDocumento?: boolean
  alCambiarLaFecha?: () => void
  children?: ReactNode
}) {
  const { datos, onCambiar, problemaDe } = props

  return (
    <>
      <Campo etiqueta="Apellidos" problema={problemaDe('apellidos')}>
        <TextInput
          className={CAMPO}
          value={datos.apellidos}
          onChangeText={(apellidos) => onCambiar({ ...datos, apellidos })}
        />
      </Campo>

      <Campo etiqueta="Nombres" problema={problemaDe('nombres')}>
        <TextInput
          className={CAMPO}
          value={datos.nombres}
          onChangeText={(nombres) => onCambiar({ ...datos, nombres })}
        />
      </Campo>

      {/* No hay <input type="date"> en React Native. El texto crudo alcanza
          porque validarPersona y validarIngreso rechazan lo que no sea una
          fecha real del almanaque: cambia la comodidad, no la garantia. */}
      <Campo etiqueta="Fecha de nacimiento" problema={problemaDe('fechaDeNacimiento')}>
        <TextInput
          className={CAMPO}
          placeholder="aaaa-mm-dd"
          keyboardType="numbers-and-punctuation"
          value={datos.fechaDeNacimiento}
          onChangeText={(fechaDeNacimiento) => {
            onCambiar({ ...datos, fechaDeNacimiento })
            props.alCambiarLaFecha?.()
          }}
        />
      </Campo>

      {props.children}
      {!props.sinDocumento && (
        <Documento datos={datos} onCambiar={onCambiar} problema={problemaDe('numeroDeDocumento')} />
      )}

      <Campo etiqueta="Domicilio" problema={problemaDe('domicilio')}>
        <TextInput
          className={CAMPO}
          value={datos.domicilio}
          onChangeText={(domicilio) => onCambiar({ ...datos, domicilio })}
          autoComplete="street-address"
        />
      </Campo>

      <Campo
        etiqueta="Teléfono de contacto / emergencias"
        problema={problemaDe('telefonoDeContacto')}
      >
        <TextInput
          className={CAMPO}
          value={datos.telefonoDeContacto}
          onChangeText={(telefonoDeContacto) => onCambiar({ ...datos, telefonoDeContacto })}
          keyboardType="phone-pad"
          autoComplete="tel"
        />
      </Campo>
      <Campo etiqueta="Responsable (opcional)">
        <TextInput
          className={CAMPO}
          value={datos.responsable ?? ''}
          onChangeText={(responsable) => onCambiar({ ...datos, responsable })}
        />
      </Campo>
    </>
  )
}
