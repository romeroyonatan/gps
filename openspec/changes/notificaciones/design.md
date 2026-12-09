## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- La auditoría se escribe con `core.auditoria.registrar(datos, tx)`, dentro de la transacción
  del cambio. Las transacciones de SQLite son sincrónicas y el bus de eventos no: lo que tiene
  que quedar junto con el hecho no puede ir por el bus.
- Cada pedido trae el `Actor` con sus funciones vigentes (`RolConAmbito`), reconstruidas desde
  cargos, equipos y pertenencias. Jefatura, dirección y comisionado ya son funciones:
  `jefeDeGrupo`, `directorDeGrupo` y `comisionadoDeDistrito`.
- Con `administrar-estructura`, el permiso guarda su distrito al emitirse.
- El test de inventario de `services/backend` exige que toda mutation esté en
  `ACCIONES_AUDITADAS`.

## Goals / Non-Goals

**Goals:**
- Que una acción exista si y sólo si existe el trámite que la pide.
- Que quién ve qué salga de las funciones vigentes, sin listas de personas que mantener.

**Non-Goals:**
- Envío push y correo: la app tiene que estar abierta para enterarse al instante.
- Compartir las señales entre varios procesos: hoy hay uno solo.
- Preferencias de qué avisos recibir.
- Avisos de pases entre grupos y de cierre de grupo: llegan con sus cambios, sobre esta misma
  interfaz.

## Decisions

**Un módulo sin dependencias, al que los productores llaman en su transacción.**
`notificaciones/dominio/publico.ts` publica `avisar(datos, tx)` y `resolver(clave,
resolucion, tx)`, sincrónicos, con la misma forma que la auditoría. `salidas` suma
`notificaciones` a sus dependencias y llama a los dos desde emitir, firmar y anular. Así una
acción nace y se resuelve en la misma transacción que su trámite. Alternativa descartada: que
`notificaciones` escuche los eventos de cada módulo. Lo haría depender de todos, y una
reacción fallida perdería justo la tarea que alguien tenía que hacer.

**La clave de una acción la elige el productor.** Por ejemplo `firma:<permisoId>:<cargo>`.
`resolver` cierra todas las acciones pendientes con esa clave o con ese prefijo, que es lo que
necesita anular: `firma:<permisoId>:` resuelve las tres. `UNIQUE (clave)` evita duplicar la
misma acción.

**El destinatario es una función en un ámbito: `(rol, ambito_tipo, ambito_id)`.** La bandeja
filtra con las funciones del `Actor` que pregunta. Eso resuelve sin código aparte al nuevo
ocupante, al que deja la función y al que no tiene usuario. El administrador elevado no ve los
avisos de todos: la elevación es para administrar, no para hacer las tareas de otros.

**El estado se deriva al leer.** La tabla guarda `fecha_limite` y `resuelta_en` con su
`resolucion`. Vencida es «no resuelta y `fecha_limite` anterior a hoy», con la fecha de
`core.reloj`. No hay proceso programado. La regla de que una firma no se registra después del
día de la salida es de `salidas`, en su `/dominio`, para que la pantalla tampoco la ofrezca.

**La lectura es una tabla aparte: `lecturas (notificacion, persona, leida_en)`.** Leída es que
haya fila, o que la acción esté resuelta. Marcar como no leída borra la fila: es estado
personal, no historia, y por eso queda fuera de la auditoría. El test de inventario suma una
lista de mutations exentas, cada una con su motivo, y falla si una exenta no existe. Así la
excepción no crece en silencio.

**El orden y la página se arman en SQL.** Una clave de orden calculada —acción pendiente,
informativo sin leer, historial— y dentro de cada grupo la fecha que corresponde, con
`LIMIT 20 OFFSET`. Una persona tiene decenas de avisos, no miles. El contador es la misma
consulta sin página.

**Tiempo real con un WebSocket que sólo dice «cambió».** `Bun.serve` trae WebSocket con
suscripción por temas, y el navegador y React Native lo traen nativo, sin dependencias. SSE
se descartó porque React Native no trae `EventSource`.

- El endpoint vive en `services/backend`, junto a las rutas de auth: autentica la conexión con
  la cookie en web y con el bearer en mobile, arma el `Actor` igual que un pedido, y suscribe
  el socket a un tema por función, `rol:ambito_tipo:ambito_id`.
- `notificaciones` no conoce a Bun, por la regla de portabilidad: su `publico.ts` expone
  `alCambiar(listener)`, y el backend registra uno que publica en el tema del destinatario.
- La señal no lleva datos. El cliente invalida la consulta de la bandeja y vuelve a pedirla,
  así que lo que se ve sigue pasando por la autorización. Un socket con funciones viejas recibe
  a lo sumo una señal de más, que no revela nada.
- Sale después del commit. `avisar` y `resolver` corren dentro de la transacción, que en
  SQLite es sincrónica, y encolan la señal con `queueMicrotask`, que corre cuando la
  transacción ya terminó. Si la transacción falló, la señal sobra y el cliente vuelve a pedir
  lo mismo.
- Al reconectarse, el cliente vuelve a pedir la bandeja. Las consultas al abrir la app y al
  volver a la pestaña quedan como respaldo.

**El texto se escribe al crear el aviso, y es corto.** «Firmar el permiso SAL-2026-0147 —
Campamento en Tandil». Sólo lo ve quien ya puede ver el permiso, y el enlace vuelve a pasar
por la autorización de `salidas`.

## Risks / Trade-offs

- [Un productor olvida resolver su acción] → queda vencida al pasar la fecha límite y sale de
  lo pendiente. Toda acción tiene fecha límite justamente por esto.
- [Con la app cerrada no llega nada] → la bandeja se pide al entrar; el push llega después.
- [Las suscripciones viven en la memoria del proceso] → un reinicio corta las conexiones y
  los clientes se reconectan solos. Con varios procesos habrá que compartir las señales, por
  ejemplo con Redis, igual que el límite de búsquedas.
- [Un permiso emitido antes de este cambio no tiene acciones] → la migración no las inventa.
  Los permisos emitidos pendientes se siguen firmando como hasta ahora.

## Migration Plan

Las tablas del módulo nuevo se crean al arrancar, vacías. Volver atrás es sacar el módulo de
`modules.ts` y revertir la llamada desde `salidas`.
