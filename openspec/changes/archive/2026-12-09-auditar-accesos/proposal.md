## Why

La auditoría registra quién modificó qué, pero no quién entró al sistema ni quién miró los
datos personales de la gente, que es lo que más importa cuando hay una sospecha de mal uso. Y
quien revisa la auditoría de su grupo ve también sus propias acciones, así que sabe qué de lo
suyo quedó registrado.

## What Changes

- **Nadie ve sus propias acciones en la auditoría**, ni en la pantalla ni en la exportación. La
  secretaria ve lo que hizo el jefe de grupo, y no lo que hizo ella. El administrador elevado
  ve todo, incluido lo suyo.
- **Inicio de sesión**: se registra cada inicio exitoso, con el proveedor y la plataforma, y
  cada intento con una cuenta no vinculada, como rechazado y sin el correo. El cierre de sesión
  ya se registraba. Inicios y cierres se asocian al grupo al que la persona pertenece ese día,
  así los ve la jefatura y la Secretaría de ese grupo.
- **Acceso a datos personales**: se registra cada consulta de la ficha de una persona, de la
  nómina del grupo y sus exportaciones, del detalle y del PDF de un permiso de salida, de la cuenta corriente
  de un grupo y del resumen de cuentas, y de la propia auditoría. Se registra qué se miró, no
  los datos que se vieron.
- **Sin registro no hay datos**: si el acceso no se puede registrar, los datos no se muestran.
- La ficha de una persona pasa a pedirse por su id, para poder registrar a quién se miró. Hoy
  se arma desde la lista entera del grupo.
- **BREAKING**: la auditoría deja de mostrarle a cada persona sus propias acciones.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `auditoria`: la consulta excluye las acciones propias; se registran inicios de sesión y
  accesos a datos personales, y un acceso que no se registra no se muestra.

## Impact

- `packages/auditoria`: la regla de las acciones propias en `listar`, que también usa la
  exportación.
- `packages/auth`: eventos de inicio de sesión y de intento rechazado, y el grupo en los de
  sesión.
- `packages/personas`: query `persona(personaId)` y registro de las lecturas de personas.
- `packages/afiliacion`, `packages/salidas` y `packages/tesoreria`: registro de las lecturas de
  la nómina, del PDF del permiso y de las cuentas.
- `apps/web` y `apps/mobile`: la ficha pide su persona por id.
- `CLAUDE.md` y `docs/arquitectura.md`: la auditoría registra también lecturas.
- Va antes de los demás cambios: las pantallas nuevas que agregan se auditan al leerse.
