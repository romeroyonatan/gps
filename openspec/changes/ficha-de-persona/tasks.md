## 1. Dominio

- [ ] 1.1 `personas/dominio`: normalización para buscar (minúsculas, sin diacríticos, sin puntos) y que la Nómina la use. Verificar con tests de "nunez" contra "Núñez" y de "30.123.456".
- [ ] 1.2 `personas/dominio`: armar la historia ordenada con pertenencias, cargos y equipos, marcando anuladas y revocados. Verificar con tests puros de un cambio de rama, un pase entre grupos y un alta anulada.

## 2. Servidor

- [ ] 2.1 `estructura/publico.ts`: `nombresPorId` con grupos y unidades cerrados incluidos. Verificar con un test de servicio con una unidad cerrada.
- [ ] 2.2 `buscarPersonas(alcance, texto)` sobre los grupos cuyo padrón ve quien busca, con el corte en cincuenta para el elevado. Verificar con tests de los escenarios de "Buscar personas", incluido el comisionado que no encuentra a nadie.
- [ ] 2.3 `historiaDe(alcance, personaId)` con la autorización de la ficha. Verificar con tests de los escenarios de "Historia de una persona", incluido el grupo anterior que ya no la ve.
- [ ] 2.4 Auditar las dos lecturas con el registro de `auditar-accesos`: `personas.buscar` con la cantidad de resultados y sin el texto, y `persona.historia` con la persona como objetivo. Verificar con tests de servicio que los eventos no guardan el texto buscado y que, si el registro falla, no se devuelve nada.
- [ ] 2.5 Queries en el esquema, `bun run schema` y codegen. Verificar `bun run check`.

## 3. Web

- [ ] 3.1 Buscador de personas en el directorio, visible si quien mira ve algún padrón. Verificar a 375px buscando por apellido sin acento y por DNI con puntos.
- [ ] 3.2 Sección de historia en la ficha con cinco filas y la pantalla `/grupos/:id/personas/:personaId/historia`. Verificar a 375px con alguien que pasó de rama y de grupo en el demo.

## 4. Mobile

- [ ] 4.1 Gemelas del buscador y de la historia con las piezas de `apps/mobile/src/ui.tsx`. Verificar en Expo comparando lado a lado con la web angosta.

## 5. Cierre

- [ ] 5.1 `packages/demo` siembra una persona con historia en dos grupos, un cargo vencido y un alta anulada. Verificar con `bun run demo`.
- [ ] 5.2 `CLAUDE.md`: sale "forma de buscar a alguien sin saber su grupo" de lo que no existe. Verificar `bun run check` verde.

## Workflow follow-up

- Implementar después de `auditar-accesos`, `ciclo-de-la-pertenencia` y `pases-entre-grupos`.
