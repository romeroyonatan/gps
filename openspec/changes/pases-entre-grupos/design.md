## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- `ciclo-de-la-pertenencia` deja en `personas` la búsqueda por documento con su límite y la
  función única que termina una pertenencia —con sus cargos de grupo y su Secretaría— dentro
  de una transacción, publicando `PertenenciasTerminadas` después.
- `notificaciones` recibe avisos y resoluciones dentro de la transacción del productor, con
  una clave que elige el productor y destinatarios por función.
- `administrar-estructura` publica `GrupoCerrado`.
- El índice parcial de `pertenencias` admite una sola vigente por persona: es la garantía
  final de que dos aceptaciones no pasan las dos.
- Afiliación ya no cobra dos veces a quien se muda en el período: su anti-join cruza grupos.

## Goals / Non-Goals

**Goals:**
- Que el pase sea una sola escritura, sin un intervalo en que la persona no tenga grupo.
- Que ningún grupo vea datos de alguien que todavía no es suyo.

**Non-Goals:**
- Pasar los cargos al grupo nuevo: el destino nombra los suyos.
- Pases en lote, por ejemplo una patrulla entera.
- Que el comisionado o Administración intervengan en pases ordinarios. Administración sólo puede iniciar una solicitud como grupo destino durante la puesta en marcha sin jefatura; el grupo de origen conserva la aceptación o el rechazo.

## Decisions

**La solicitud es una tabla de `personas`, no un módulo aparte.** Todo lo que toca —la
persona, la pertenencia, la búsqueda, la función de terminar— es de `personas`, y un módulo
nuevo tendría que pedirle a `personas` que escriba por él. La tabla `solicitudes_de_pase`
guarda la persona, el origen, el destino, quién inició, la unidad, el estado, la fecha de
creación y quién y cuándo la resolvió.

Durante la puesta en marcha, Administración puede iniciar como destino sólo si el grupo no
tiene jefatura vigente y la solicitud es para designar a esa persona como primera jefatura.
La aceptación sigue siendo exclusivamente del grupo de origen. Al concretarse el pase, la
misma ficha queda en el grupo nuevo y Administración puede completar `ponerEnMarcha` sin
crear otra pertenencia ni otra persona. Esta excepción no habilita a Administración a aceptar
o rechazar pases.

**«Vencida» se deriva de la fecha de creación, no se escribe.** Pendiente con 30 días o más
es vencida, sin proceso programado, igual que en las notificaciones. Los estados escritos son
pendiente, aceptada, rechazada, rechazada automáticamente, cancelada y sin efecto. La regla
de los 30 días y la de qué transiciones valen van a `personas/dominio/pases-entre-grupos.ts`,
para que las pantallas no ofrezcan lo que se va a rechazar.

**Aceptar es una transacción que relee todo adentro.** Dentro de la transacción se vuelve a
leer la solicitud, la pertenencia vigente y la unidad. Después termina la pertenencia de
origen con la función compartida, inserta la de destino con la misma categoría, marca
aceptada la solicitud y rechazadas automáticamente las otras pendientes de esa persona.
Resuelve sus acciones, deja los informativos y registra la auditoría. SQLite serializa las
escrituras y la transacción es sincrónica: la segunda aceptación lee que la persona ya no
está en el origen y deja su solicitud sin efecto. Si algo se cuela, el índice parcial la
rechaza. La aceptación del mismo día de un ingreso usa la misma regla de anulación que la
baja, así que no hace falta un caso aparte.

**La validación del grupo abierto va antes.** Que el destino y la unidad sigan abiertos lo
sabe `estructura`, que es asíncrona: se consulta antes de abrir la transacción, como hacen
`crearPersona` y `registrarPases`. Un cierre que caiga justo en medio se arregla solo, porque
la reacción a `GrupoCerrado` termina las pertenencias del grupo cerrado.

**Avisos con claves `pase:<solicitud>`.** La solicitud avisa a dos funciones del otro grupo,
jefatura y Secretaría, con la misma clave y el vencimiento como límite; `resolver` las cierra
juntas. Los informativos se dirigen a las mismas dos funciones del grupo que inició. El del
rechazo automático dice «ya cambió de grupo» y nada más.

**El destino no ve datos hasta el pase.** La solicitud devuelve nombre, apellido y grupo de
origen, que es lo mismo que la búsqueda por documento. El origen ve la ficha completa porque
es su gente. Después del pase, el destino ve a la persona por las políticas de siempre,
porque ya pertenece a su grupo.

**El cierre de un grupo cancela sus solicitudes.** `personas` ya escucha `GrupoCerrado`; la
misma reacción cancela las pendientes donde el grupo es origen o destino y resuelve sus
acciones.

## Risks / Trade-offs

- [El origen nunca contesta] → la solicitud vence a los 30 días y el destino puede volver a
  pedir; mientras, la acción pendiente le recuerda al origen.
- [Un grupo pide pases de personas ajenas para enterarse de en qué grupo están] → la búsqueda
  que lo permite tiene el límite de diez por minuto, y cada solicitud queda auditada.
- [Un pase aceptado por error] → no se deshace: se pide el pase de vuelta. Los cargos que
  perdió en el origen se vuelven a asignar.

## Migration Plan

Una migración de `personas` crea `solicitudes_de_pase`, vacía. Volver atrás es revertir el
código; la tabla no molesta.
