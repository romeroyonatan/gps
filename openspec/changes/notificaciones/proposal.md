## Why

Quien tiene algo que hacer en GPS hoy se entera por fuera: el comisionado sabe que tiene un
permiso para firmar porque alguien se lo dice. La gente que usa la app es voluntaria y entra
pocos minutos: necesita abrirla y ver de un vistazo qué le toca hacer y para cuándo, sin
revisar novedades que ya no importan. Los pases entre grupos, que vienen después, dependen
de esto desde el primer día.

## What Changes

- **Bandeja de notificaciones**, accesible desde un ícono con contador en la cabecera, en web
  y en mobile. No es un destino de la barra del grupo: los avisos cruzan grupos.
- **Dos clases de aviso**:
  - **Acción**: algo que alguien tiene que hacer, con fecha límite. Está pendiente hasta que
    alguien actúa o el trámite se cancela; entonces queda resuelta y leída para todos. Si la
    fecha límite pasa sin que se actúe, queda vencida.
  - **Informativo**: algo importante que conviene saber, sin nada que hacer. Llega nuevo y
    cada uno lo lee.
- **Los avisos van a una función en un ámbito** —la jefatura de un grupo, el comisionado de
  un distrito—, no a una persona: quien asume la función ve lo pendiente, y quien la deja de
  ocupar deja de ver sus avisos.
- **Orden**: primero las acciones que todavía se pueden hacer, de la fecha límite más cercana
  a la más lejana; después los informativos sin leer; al final el historial.
- **Lectura individual**, que se puede marcar y desmarcar. Las notificaciones no se borran;
  la bandeja muestra veinte por página.
- **Las marcas de lectura quedan fuera de la auditoría**, como excepción escrita: son una
  preferencia personal, no un dato del negocio.
- **Primer productor: las firmas de los permisos de salida.** Al emitir, cada uno de los tres
  firmantes recibe su acción, con la fecha de inicio de la salida como límite. Una firma
  pendiente ya no se puede registrar después de ese día.
- **La bandeja se actualiza sola** mientras la app está abierta: un WebSocket avisa que algo
  cambió, sin datos, y el cliente vuelve a pedir la bandeja con la consulta autorizada.
- Sin envío al teléfono todavía: la bandeja es la fuente, y el envío push llega después sobre
  el mismo dato.

## Capabilities

### New Capabilities

- `notificaciones`: la bandeja de cada persona —qué avisos le llegan, en qué estado están,
  cómo se ordenan y cómo se leen—.

### Modified Capabilities

- `salidas`: los firmantes reciben el aviso al emitirse el permiso, y una firma pendiente
  vence al terminar el día de inicio de la salida.

## Impact

- `packages/notificaciones`: módulo nuevo, sin dependencias, con sus tablas, su esquema y su
  `publico.ts` para que otros módulos avisen y resuelvan.
- `packages/salidas`: suma la dependencia de `notificaciones`; emitir, firmar y anular avisan o
  resuelven en su misma transacción; la regla de vencimiento de la firma.
- `services/backend`: `modules.ts`; el endpoint de WebSocket sobre `Bun.serve`; la lista de mutations exentas de auditoría en
  `auditoria.ts` y su test.
- `packages/api`: el hook que escucha el WebSocket e invalida la bandeja.
- `apps/web` y `apps/mobile`: ícono con contador en la cabecera y pantalla de la bandeja.
- `packages/demo`, `schema.gql`, `CLAUDE.md` (la excepción de auditoría) y
  `docs/arquitectura.md`.
- Depende de `administrar-estructura`: el aviso al comisionado usa el distrito guardado en el
  permiso al emitirse.
