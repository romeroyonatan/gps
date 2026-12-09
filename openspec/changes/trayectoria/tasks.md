## 1. Subunidades en estructura

- [ ] 1.1 `RAMAS` suma `subunidad` (Seisena, Patrulla, Equipo, `null` en Castores) y su lookup en `dominio/unidades.ts`. Verificar con `estructura/test/ramas.test.ts`.
- [ ] 1.2 Tablas `subunidades` y `periodos_de_subunidad`, con `UNIQUE (unidad, nombre)`, migración con `bunx drizzle-kit generate --name subunidades` y alta en `migraciones.ts`. Verificar con el test de migraciones.
- [ ] 1.3 Abrir, cerrar, reabrir y renombrar subunidades, y `subunidadesDeLaUnidad` con abiertas y cerradas, con la política de unidades existente y auditoría. Verificar con tests de servicio de los escenarios de "Abrir, cerrar, reabrir y renombrar una subunidad", incluidas la rama sin subunidad y la unidad cerrada.
- [ ] 1.4 Mutations y campo `subunidades` en el esquema de `estructura`, `ACCIONES_AUDITADAS`, `bun run schema` y codegen. Verificar `bun run check`.

## 2. Evento de cambio de unidad

- [ ] 2.1 Declarar `CambioDeUnidad` en `personas/dominio/publico.ts` y publicarlo después del commit de la ceremonia, el pase dentro de la rama, el cambio de unidad y el cambio de categoría, con el error al log. Verificar con un test que afirma que cada uno publica una vez por operación.

## 3. Módulo trayectoria

- [ ] 3.1 Crear `packages/trayectoria` copiando `packages/sistema`, con su `package.json`, su `Module` y `accesoAlModulo`, y registrarlo en `services/backend/src/modules.ts`. Verificar `bun run check` con el módulo vacío.
- [ ] 3.2 `dominio/fechas.ts`: validar y comparar fechas parciales. Verificar con tests de "2019", "2019-13", "2019-02-31" y del orden entre precisiones distintas.
- [ ] 3.3 `dominio`: normalización del detalle, validaciones de tramo y de carga de progresión, y `politicas.ts` (catálogo para Administración; carga para jefatura y Secretaría; lectura para quien ve a la persona). Verificar con tests de cada rechazo de las specs.
- [ ] 3.4 Tablas `progresiones`, `ramas_de_progresion`, `progresiones_de_persona` con su `UNIQUE` parcial, y `tramos`, migración y `migraciones.ts`. Verificar con el test de migraciones, incluido que una anulada no choca con una nueva.
- [ ] 3.5 Servicio del catálogo: crear, renombrar, cambiar ramas y desactivar, con auditoría. Verificar con tests de "Catálogo de progresiones" y "Renombrar y desactivar progresiones".
- [ ] 3.6 Servicio de la trayectoria: registrar, corregir y anular progresiones y tramos; `trayectoriaDe(persona)`; `subunidadesConGente(unidad)`. Verificar con tests de la promesa repetida, la promesa scout de un rover, la especialidad repetida con otra capitalización, la anulada que se vuelve a cargar, el tramo sin subunidad y el tramo con subunidad ajena.
- [ ] 3.7 Auditar `trayectoriaDe` como lectura con el registro de `auditar-accesos`: acción `trayectoria.consultar` con la persona como objetivo. Verificar con un test de servicio que queda el evento y que, si el registro falla, no se devuelve la trayectoria.
- [ ] 3.8 Suscriptor a `CambioDeUnidad` y `PertenenciasTerminadas` que cierra los tramos abiertos con la víspera. Verificar con tests de integración del pase de unidad y del pase entre grupos.
- [ ] 3.9 Esquema GraphQL, `ACCIONES_AUDITADAS`, `bun run schema` y codegen. Verificar `bun run check`.

## 4. Web

- [ ] 4.1 La trayectoria en `/grupos/:id/personas/:personaId/historia`: tramos y progresiones junto a la historia de `personas`, con el origen de cada fila, los formularios de carga, corrección y anulación, y una `Seccion` de resumen en la ficha. Verificar a 375px con el demo, cargando una promesa con fecha de sólo año y una especialidad con detalle.
- [ ] 4.2 Patrullas en la pantalla de unidades: abrir, cerrar, reabrir, renombrar y repartir chicos. Verificar a 375px repartiendo dos chicos en dos patrullas.
- [ ] 4.3 Pantalla del catálogo para Administración diocesana. Verificar a 375px creando, renombrando y desactivando una progresión.

## 5. Mobile

- [ ] 5.1 Gemelas de las tres pantallas con las piezas de `apps/mobile/src/ui.tsx`. Verificar en Expo comparando lado a lado con la web angosta.

## 6. Cierre

- [ ] 6.1 Sembrar en `packages/demo` un catálogo de ejemplo, patrullas y una trayectoria completa —tramos con fecha de sólo año, promesas de dos ramas y especialidades—. Verificar con `bun run demo` que la historia muestra el caso del chico de seis años en el grupo.
- [ ] 6.2 Actualizar `docs/arquitectura.md` y `CLAUDE.md` (módulo nuevo, subunidades, evento `CambioDeUnidad`, catálogo administrado). Verificar `bun run check` verde.

## Workflow follow-up

- Implementar después de `auditar-accesos`, `administrar-estructura`, `ciclo-de-la-pertenencia`, `pases-entre-grupos` y `ficha-de-persona`.
