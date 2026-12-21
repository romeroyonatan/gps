# Proposal

## Why

GPS exige un número oficial para crear un grupo. En Brújula hay grupos en formación (E/F) que ya tienen personas y necesitan operar, pero darles un número ficticio mezclaría el padrón provisorio con el de los grupos reconocidos.

## What Changes

- Crear un grupo en formación por nombre y distrito, sin número oficial. Desde su apertura puede administrar padrón, unidades y jefatura con los permisos habituales.
- Permitir salidas propias y permisos de delegación para eventos compartidos con el mismo circuito de firmas que un grupo numerado. Los documentos identifican al grupo como «En formación».
- Reconocer el grupo asignándole su primer número oficial. Conserva su identidad, sus personas y su historial. La afiliación y la cuenta corriente quedan habilitadas a partir del reconocimiento, sin efecto retroactivo.
- Admitir importaciones E/F de Brújula únicamente cuando la correspondencia de archivo, grupo y distrito está confirmada. No incluir automáticamente E/F bajo un equipo diocesano o bajo «Grupos Inactivos».
- **BREAKING**: `Grupo.numero` pasa a admitir `null`; los consumidores muestran «En formación» en vez de fabricar un número.

## Capabilities

### New Capabilities

- `grupos-en-formacion`: apertura, padrón, reconocimiento e importación de grupos sin número oficial.

### Modified Capabilities

- `salidas`: identifica y tramita permisos para grupos en formación, sin cambiar firmantes ni modificar permisos ya emitidos al reconocer el grupo.
- `tesoreria`: no abre cuentas ni acepta pagos de un grupo por fechas anteriores al reconocimiento.

## Impact

Cambio separado de `administrar-estructura`: reutiliza sus reglas de administración de grupos, sin reabrir esa propuesta. Abarca `estructura`, `salidas`, `afiliacion`, `tesoreria`, GraphQL, web y mobile, y el importador de Brújula. No cambia licencias, pertenencias sin unidad ni tipos de documento.
