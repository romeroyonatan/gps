## Why

Una persona que se muda de grupo no se puede pasar: el grupo nuevo no la puede dar de alta
porque su documento ya existe, y el viejo no tiene cómo soltarla. Con la baja y la
reincorporación se podría simular, pero se perdería que fue un pase, ninguno de los dos grupos
se enteraría del otro, y entre la baja y el alta la persona quedaría sin grupo.

## What Changes

- **Solicitud de pase** entre dos grupos: la inicia la jefatura o la Secretaría de cualquiera
  de los dos —el de origen eligiendo de su nómina, el de destino buscando por documento— y la
  acepta la jefatura o la Secretaría del otro.
- **El destino elige la unidad**: al pedir, si inicia; al aceptar, si inicia el origen. Un
  adherente no lleva unidad. La categoría se conserva.
- **Aceptar hace el pase en el acto**: la pertenencia de origen termina la víspera, con sus
  cargos de grupo y su Secretaría, y la de destino empieza ese día. La persona y su historia
  son las mismas.
- **Quien inicia puede cancelar y el otro grupo puede rechazar**, sin tocar nada de la
  persona.
- **Vence a los 30 días.** Vencida, no se acepta: se inicia otra.
- **Puesta en marcha**: si la primera jefatura que designa Administración ya pertenece a otro grupo, no se crea una ficha duplicada. Administración puede iniciar una solicitud de pase hacia el grupo nuevo; el grupo de origen debe aceptarla antes de que se complete la puesta en marcha con esa misma persona.
- **Queda sin efecto** si al aceptar la persona ya no está en el grupo de origen o el destino
  cerró. Si sólo cerró la unidad elegida, el destino elige otra antes de concretar.
- **Puede haber varias solicitudes por la misma persona**: la primera aceptada gana y las
  demás se rechazan solas, avisando sin decir a qué grupo se fue.
- **Avisos**: la solicitud es una acción para la jefatura y la Secretaría del otro grupo, con
  el vencimiento como fecha límite; aceptación y rechazo son informativos para quien la
  pidió.
- Cerrar un grupo cancela sus solicitudes pendientes, de entrada y de salida.

## Capabilities

### New Capabilities

- `pases-entre-grupos`: la solicitud de pase de una persona de un grupo a otro, su
  aceptación, rechazo, cancelación y vencimiento, y lo que el pase hace con la pertenencia.

### Modified Capabilities

(ninguna)

## Impact

- `packages/personas`: dominio (reglas de la solicitud y su estado), tabla de solicitudes,
  migración, servicio, esquema; reutiliza la búsqueda por documento y la función que termina
  pertenencias; avisa con `notificaciones`, que suma a sus dependencias; reacciona a
  `GrupoCerrado` cancelando solicitudes.
- `apps/web` y `apps/mobile`: pedir un pase desde la ficha de la persona y desde la Nómina por
  documento, integrar la solicitud especial de primera jefatura con la puesta en marcha, y la
  pantalla de la solicitud para aceptar, rechazar o cancelar.
- `packages/demo`, `schema.gql`, `services/backend/src/auditoria.ts`, `CLAUDE.md`.
- Depende de `administrar-estructura`, `ciclo-de-la-pertenencia` y `notificaciones`.
