## 1. Dominio

- [ ] 1.1 `personas/src/dominio/pases-entre-grupos.ts`: estados, vencimiento a los 30 días, transiciones válidas y quién puede cada una (inicia, acepta, rechaza, cancela), y la unidad según la categoría. Verificar con tests puros de cada transición, del día 29 y del día 30, y de que quien inició no acepta.

## 2. Servidor

- [ ] 2.1 Tabla `solicitudes_de_pase`, migración con `bunx drizzle-kit generate --name solicitudes-de-pase` y `migraciones.ts`. Verificar con el test de migraciones.
- [ ] 2.2 `pedirPase` desde el origen y desde el destino, con la acción para el otro grupo y auditoría en la misma transacción. Permitir a Administración iniciarlo como destino sólo durante la puesta en marcha de un grupo sin jefatura, para designar a la primera jefatura; el origen sigue aceptando o rechazando. Verificar con tests de los escenarios de "Pedir un pase".
- [ ] 2.3 `aceptarPase` en una transacción que relee la solicitud y la pertenencia, termina la de origen con la función compartida, crea la de destino, rechaza las otras pendientes y resuelve e informa. Verificar con tests: pase con historia por fecha, cargos y Secretaría terminados en el origen, acceso del destino en `funcionesVigentes`, solicitud vencida, persona que ya se fue, unidad cerrada y dos solicitudes de la misma persona.
- [ ] 2.4 `rechazarPase`, `cancelarPase` y `elegirUnidadDelPase` para el destino, con auditoría y resolución de la acción. Verificar con tests de los escenarios de "Cancelar y rechazar" y de la unidad cerrada.
- [ ] 2.5 La reacción a `GrupoCerrado` cancela las solicitudes pendientes del grupo. Verificar con un test del escenario "Cierre del destino".
- [ ] 2.6 Consultas: las solicitudes de un grupo, entrantes y salientes, con sólo nombre, apellido y grupo de la persona para el destino. Verificar con un test que el destino no recibe documento, domicilio ni teléfono.
- [ ] 2.7 Mutations y queries en el esquema, `ACCIONES_AUDITADAS`, `bun run schema` y codegen. Verificar `bun run check`.

## 3. Web

- [ ] 3.1 Pedir un pase desde la ficha de la persona, para enviarla, y desde la Nómina, para traer a alguien por documento, eligiendo la unidad. En la puesta en marcha, si el documento ya pertenece a otro grupo, ofrecer esta solicitud sin duplicar la ficha; tras la aceptación del origen, permitir completar la designación de la primera jefatura. Verificar a 375px con el demo pidiendo un pase en cada dirección y completando este caso.
- [ ] 3.2 Pantalla de la solicitud, a la que lleva el aviso: aceptar eligiendo unidad si falta, rechazar o cancelar según quién mira, y el estado cuando ya no está pendiente. Verificar a 375px aceptando un pase y viendo a la persona en la Nómina del destino.

## 4. Mobile

- [ ] 4.1 Gemelas de las pantallas de web con las piezas de `apps/mobile/src/ui.tsx`. Verificar en Expo comparando lado a lado con la web angosta.

## 5. Cierre

- [ ] 5.1 `packages/demo` siembra una solicitud pendiente en cada dirección y una aceptada. Verificar con `bun run demo`.
- [ ] 5.2 Actualizar `CLAUDE.md` (sale "cambio de grupo" de lo que no existe) y `docs/arquitectura.md`. Verificar `bun run check` verde.

## Workflow follow-up

- Implementar después de `administrar-estructura`, `ciclo-de-la-pertenencia` y `notificaciones`.
