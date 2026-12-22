## 1. Dominio

- [x] 1.1 `personas/src/dominio/pertenencia.ts`: `validarBaja`, `validarCambioDeCategoria` y `estaAnulada` (`hasta` anterior a `desde`). Verificar con tests de cada rechazo de los escenarios de "Dar de baja a una persona" y "Cambiar de categoría", y de que una pertenencia que empezó hoy se acepta.
- [x] 1.2 `validarPase` acepta otra unidad abierta de la misma rama como beneficiario, sin cambiar `destinosDelPase`. Verificar con `personas/test/pases.test.ts`: misma rama aceptada, otra rama fuera del catálogo rechazada, dirigente rechazado.
- [x] 1.3 `responsable` en `DatosDePersona`, opcional en `validarPersona`. Verificar con `validaciones.test.ts` que el vacío pasa.

## 2. Servidor

- [x] 2.1 Columna `responsable` y migración con `bunx drizzle-kit generate --name responsable`. Verificar con `personas/test/migraciones.test.ts`.
- [x] 2.2 Función única para terminar una pertenencia (pertenencia, cargos de grupo y Secretaría, revocando lo que empezaba ese día o después) y que la use la reacción a `GrupoCerrado`. Verificar con un test de servicio con un cargo que empieza hoy.
- [x] 2.3 `darDeBaja` en el servicio, con política, auditoría y `PertenenciasTerminadas` después del commit. Verificar con tests de servicio: baja, historia por fecha, cargo y Secretaría terminados, afiliación posterior sin la persona, invitación revocada, y el alta por error del mismo día que no aparece en `miembrosDelGrupo` ni en `miembrosActivos` de hoy.
- [x] 2.4 `cambiarDeCategoria` en el servicio, con auditoría de categoría y unidad. Verificar con tests: dirigente a adherente conserva el cargo y pierde el rol `dirigente` en `funcionesVigentes`; adherente a dirigente lo gana; un cambio sobre un alta de hoy deja la anterior anulada.
- [x] 2.5 `personaPorDocumento` con el límite de diez por minuto por persona sobre `core.reloj`, compartido con las respuestas de duplicado de `crearPersona`; el alta exitosa no lo consume. Distinguir sin grupo, otro grupo y este grupo en el alta. Verificar con tests: los tres casos, la undécima búsqueda rechazada, el límite compartido y la ventana que se libera.
- [x] 2.6 Auditar `personaPorDocumento` (`persona.buscarPorDocumento`) y las respuestas que revelan un duplicado en el alta (`persona.buscarDocumentoEnAlta`) con el registrador de lecturas, la cantidad de resultados y sin el documento. Verificar que ninguno de los caminos revela el resultado si falla el registro.
- [x] 2.7 `reincorporarPersona` con política del grupo destino y auditoría. Verificar con tests: reincorporación con historia intacta, una sola persona con el documento y rechazo si tiene pertenencia vigente.
- [x] 2.8 Mutations y query en el esquema, `ACCIONES_AUDITADAS`, `bun run schema` y `bun run --filter @gps/api codegen`. Verificar `bun run check`.

## 3. Web

- [x] 3.1 Ficha de persona: baja y cambio de categoría con `BOTON_AL_MARGEN`, ofrecidos sólo si las reglas del dominio lo permiten, y el responsable en los datos. Verificar a 375px con el demo dando de baja a un scout y pasando un dirigente a adherente.
- [x] 3.2 Alta: búsqueda del documento al completarlo y el formulario de reincorporación o el aviso de pase. Verificar a 375px con un DNI dado de baja y otro de otro grupo.
- [x] 3.3 Pantalla de unidades: al rechazar el cierre por tener gente, la lista de sus beneficiarios tildados con la unidad destino de la rama. Verificar a 375px vaciando y cerrando una tropa del demo.

## 4. Mobile

- [x] 4.1 Gemelas de los tres puntos de web con las piezas de `apps/mobile/src/ui.tsx`. Verificar en Expo comparando lado a lado con la web angosta.

## 5. Cierre

- [x] 5.1 `packages/demo` siembra una persona dada de baja, otra reincorporada y responsables cargados. Verificar con `bun run demo`.
- [x] 5.2 Actualizar `CLAUDE.md` (sale la deuda de baja y de cambio de categoría; búsqueda por documento con su límite) y `docs/arquitectura.md`. Verificar `bun run check` verde.

## Workflow follow-up

- Implementar después de `auditar-accesos`, que trae el registro de lecturas, y de `administrar-estructura`, del que toma el evento `PertenenciasTerminadas`, la regla de cargos y la pantalla de unidades.
