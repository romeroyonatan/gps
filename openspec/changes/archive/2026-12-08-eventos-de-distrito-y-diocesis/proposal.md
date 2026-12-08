# Proposal

## Why

GPS tramita permisos de salida por grupo, pero no permite que un distrito o la diócesis convoquen a varios grupos a un mismo evento. Tampoco permite registrar como acta los cambios posteriores a la firma ni consultar la nómina vigente sin alterar lo que se firmó originalmente.

## What Changes

- Las autoridades de distrito habilitadas, como el comisionado, podrán crear eventos de su distrito. La Jefatura Scout Diocesana y el equipo de Administración diocesana podrán crear eventos de diócesis. Quien crea el evento carga una sola vez sus datos comunes, como dirección, teléfono y responsable general.
- Cada grupo convocado podrá avisar que va, elegir participantes de su propio padrón y designar a un dirigente de la delegación entre quienes van. La organización podrá distinguir el aviso de participación de un permiso firmado.
- Cada grupo emitirá su propio permiso a partir de los datos comunes del evento. El permiso identificará al responsable general y al responsable de la delegación. Mantendrá las tres firmas de Salidas: jefe de grupo, director y comisionado del distrito del grupo, también para eventos diocesanos.
- Un grupo podrá emitir un acta sobre su permiso firmado, tanto para una salida propia como para un evento compartido. El acta registrará qué cambió —por ejemplo, personas incorporadas, lugar o recorrido—, quién lo registró y cuándo. La nómina vigente incorporará los cambios sin modificar la nómina original ni las firmas.
- Si el cambio afecta a todo el evento, el organizador emitirá una sola acta común, visible desde los permisos de los grupos. Cada grupo emitirá actas propias solo para los cambios de su participación.
- GPS generará un PDF imprimible a partir de los cambios registrados. Los adjuntos comunes seguirán disponibles, pero subir un archivo no creará un acta ni modificará los datos vigentes. En esta primera versión, el acta surtirá efecto al emitirse, sin firma ni aprobación adicional.

## Capabilities

### New Capabilities

- `eventos-compartidos`: convocatoria distrital o diocesana, aviso de participación por grupo y actas comunes del evento.

### Modified Capabilities

- `salidas`: emisión de permisos por grupo vinculados a un evento, con ambos responsables; actas propias y consulta de cambios vigentes sin alterar el permiso original firmado.
- `autorizacion-organizativa`: alcance de creación y consulta de eventos, participación por grupo y emisión y consulta de actas según su ámbito, sin ampliar el acceso al padrón de otros grupos.

## Impact

Afecta a Salidas, a las políticas de acceso por ámbito, a la API y a las pantallas web y móvil. Reutiliza el circuito existente de firmas, archivos y auditoría. No requiere modificar permisos ya firmados.
