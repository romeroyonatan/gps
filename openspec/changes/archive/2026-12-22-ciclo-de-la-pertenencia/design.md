## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- Toda pertenencia nueva sale hoy de una de tres escrituras: el alta, `cambiarDeUnidad` y
  `registrarPases`. Las dos últimas cierran la vigente con `laVispera(fecha)` antes de abrir
  la nueva, por el índice parcial que admite una sola abierta por persona, y comparten las
  reglas de fecha en `problemasDeLaFechaDelCambio`.
- `administrar-estructura` agrega la reacción al cierre de un grupo, que termina pertenencias,
  cargos de grupo y Secretaría, y el evento `PertenenciasTerminadas`, del que `auth` cuelga la
  revocación de invitaciones. También agrega la regla de que un cargo de grupo exige
  pertenecer al grupo, y la pantalla `/grupos/:id/unidades`.
- El alta rechaza un documento repetido con `DocumentoDuplicado`, sin distinguir de quién es.
- El rol de dirigente no se guarda: `funcionesVigentes` lo deriva de la categoría `activo`.

## Goals / Non-Goals

**Goals:**
- Que terminar una pertenencia se escriba de una sola manera, la use la baja o el cierre.
- Que el documento identifique a la persona para siempre: volver no crea otra ficha.

**Non-Goals:**
- Pases entre grupos: change `pases-entre-grupos`, que reutiliza la búsqueda por documento.
- Una ficha propia para el responsable, con documento y contacto: por ahora es un nombre.
- Motivo de baja.
- Deshacer una baja: se corrige reincorporando.

## Decisions

**Terminar una pertenencia es una sola función del servidor.** Pertenencia con `hasta` en la
víspera, cargos de ese grupo y Secretaría del grupo con el mismo `hasta`, todo dentro de la
transacción que reciba. La usan la baja y la reacción a `GrupoCerrado`. Un cargo o una
Secretaría que empezaban ese mismo día o después nunca rigieron, y se revocan en vez de
dejarlos con un período al revés. Después del commit se publica `PertenenciasTerminadas`.

**El mismo día anula en vez de rechazar.** Una baja o un cambio de categoría sobre una
pertenencia que empezó hoy la cierra igual con la víspera, así que queda con `hasta`
anterior a `desde`. Ese intervalo vacío no cumple `desde <= fecha <= hasta` para ninguna
fecha, y todas las consultas existentes la ignoran sin tocarlas: es la anulación. La
pantalla la muestra como «anulada» derivando de esa comparación, sin una columna nueva, y
la auditoría registra la anulación. Los cargos y la Secretaría que empezaban hoy se revocan
en la baja, por la regla general de la función que termina pertenencias. Alternativa
descartada: rechazar hasta mañana, que obliga a convivir un día con el error, y es justo el
día en que alguien lo nota.

Por eso la baja y el cambio de categoría no usan `problemasDeLaFechaDelCambio`, que rechaza
una fecha igual al `desde` vigente: la fecha es siempre hoy y no viene del formulario. Esa
regla sigue igual para el cambio de unidad y los pases, que aceptan fechas pasadas. Las reglas
propias —que la persona sea del grupo; que la categoría sea otra; la unidad según la categoría,
con la misma lógica de `validarIngreso`— van a `personas/dominio/pertenencia.ts`, para que la
ficha no ofrezca lo que se va a rechazar.

**El cambio de categoría no toca cargos ni Secretaría.** La pertenencia nueva sigue en el
mismo grupo, y la regla de `administrar-estructura` pide pertenecer al grupo, no una
categoría. El acceso de dirigente aparece o desaparece solo, porque se deriva en cada pedido.

**El pase dentro de la rama extiende `registrarPases`, no es otra operación.** `validarPase`
acepta además, como beneficiario, cualquier otra unidad abierta de la misma rama. La
transacción, el todo o nada y la auditoría son los mismos. `destinosDelPase` no cambia: la
ceremonia sigue proponiendo la rama siguiente. La pantalla es la de unidades: cuando cerrar
una unidad se rechaza por tener gente, ofrece pasarlos a otra de la rama, todos tildados.
Alternativa descartada: un modo más en la ceremonia, que filtra por edad y no sirve para
vaciar una unidad.

**La búsqueda por documento vive en `personas`, con el límite en memoria.** Una query que
devuelve el id, el nombre, el apellido y el nombre del grupo vigente. El límite es una ventana
de un minuto por persona autenticada, en un `Map` del servicio, con la hora de `core.reloj`.
No va a `Core` ni a un plugin de envelop: los consumidores están en el mismo módulo. La
consulta y la respuesta al alta duplicada comparten el límite; un alta exitosa no lo consume.
El registro de lecturas audita ambos caminos antes de responder, con la cantidad de resultados
pero sin el documento. El límite se reinicia con el proceso, como se aceptó.

**El alta busca antes de crear.** La pantalla consulta el documento cuando se completa y, si
existe, cambia el formulario: reincorporar con categoría y unidad, o el aviso de pase. El
servidor no confía en eso: `crearPersona` sigue rechazando el duplicado, ahora con un código
que distingue «sin grupo», «en otro grupo» y «en este grupo». `reincorporarPersona` crea la
pertenencia con la fecha de hoy y deja los datos personales como están: si cambiaron, se
corrigen después.

**El responsable es una columna de `personas`, texto con `''` como no cargado.** Mismo
criterio que el teléfono: `NOT NULL DEFAULT ''` evita reconstruir la tabla. Entra en
`DatosDePersona`, así que lo validan, lo guardan y lo auditan los caminos existentes.

## Risks / Trade-offs

- [La búsqueda deja saber si un documento está cargado] → sólo para las funciones habilitadas,
  diez consultas por minuto en total con las respuestas de duplicado del alta, y sin datos de contacto.
- [Una baja por error corta el acceso de un dirigente en el acto] → es lo que se pide de una
  baja; se corrige reincorporando y volviendo a asignar sus cargos.
- [El límite en memoria se pierde al reiniciar] → aceptado; con varios procesos habrá que
  compartirlo.

## Migration Plan

Una migración de `personas` agrega `responsable`. Sin datos que transformar. Volver atrás es
revertir el código; la columna no molesta.
