## 1. Historia en estructura

- [x] 1.1 Tablas `periodos_de_distrito`, `periodos_de_grupo`, `periodos_de_unidad` y `distritos_de_grupo` en `estructura/src/servidor/tablas.ts`, migración con `bunx drizzle-kit generate --name historia` que las siembra desde `creado_en`, `cerrado_en` y `distrito_id`, y alta en `migraciones.ts`. Verificar con `estructura/test/migraciones.test.ts` sembrando un grupo cerrado y otro abierto antes de migrar.
- [x] 1.2 Migración del índice de unidades: renombrar las cerradas con nombre repetido agregando el año de cierre y reemplazar el índice parcial por `UNIQUE (grupo, rama, nombre)`. Verificar con un test de migración con una cerrada y una abierta del mismo nombre.
- [x] 1.3 `gruposAbiertosEn` lee los períodos, y `publico.ts` suma el historial de distritos de los grupos. Verificar con `estructura/test/servicio.test.ts`: un grupo cerrado en 2024 y reabierto en 2026, y el distrito de un grupo antes y después de un pase.

## 2. Distritos y grupos

- [x] 2.1 `puedeAdministrarEstructura` en `estructura/src/dominio/politicas.ts`, para Administración diocesana y el administrador elevado. Verificar con un test de políticas que deniega al comisionado y a la jefatura.
- [x] 2.2 Servicio: crear, cerrar, reabrir y corregir distritos; crear, cerrar, reabrir, corregir y pasar de distrito grupos. Cada uno registra su período y su auditoría en la misma transacción; el número de un cerrado se rechaza con el ofrecimiento de reabrir; cerrar un distrito con grupos abiertos y reabrir el mismo día del cierre se rechazan. Verificar con tests de servicio de cada escenario de `specs/distritos-y-grupos`, incluido el evento de auditoría.
- [x] 2.3 Eventos `GrupoCerrado` y `DistritoCerrado` declarados en `estructura/src/dominio/publico.ts` y publicados después del commit. Verificar con un test que afirma que cada cierre publica una vez.
- [x] 2.4 Mutations en el esquema de `estructura`, sumadas a `ACCIONES_AUDITADAS`; `bun run schema` y `bun run --filter @gps/api codegen`. Verificar `bun run check` y el `schema.gql` commiteado.

## 3. Unidades

- [x] 3.1 Política de unidades para jefatura y Secretaría sobre `tieneRol`. `abrirUnidad`, `reabrirUnidad` y `renombrarUnidad` en el servicio, con períodos, la regla de nombres contra cerradas y abiertas, y auditoría. Verificar con tests de los escenarios de "Abrir una unidad", "Reabrir una unidad" y "Renombrar una unidad".
- [x] 3.2 `estructura.cerrarUnidad` en `publico.ts`, y la mutation `cerrarUnidad` en el esquema de `personas`, que rechaza si hay pertenencias vigentes. Verificar con tests de servicio: unidad vacía se cierra, unidad con un beneficiario se rechaza.
- [x] 3.3 Mutations de unidades, `ACCIONES_AUDITADAS`, schema y codegen. Verificar `bun run check`.

## 4. Reacciones al cierre

- [x] 4.1 `personas` se suscribe a `GrupoCerrado`: termina la víspera las pertenencias, los cargos de grupo y la Secretaría, con auditoría `origenInterno`, sin efectos dobles si corre dos veces. Verificar con un test de integración: grupo cerrado con jefa en Secretaría y una consulta a una fecha anterior que la sigue mostrando.
- [x] 4.2 `personas` publica `PertenenciasTerminadas`, declarado en su `publico.ts`, después de cerrar las pertenencias, y `auth` se suscribe y revoca las invitaciones pendientes de quienes quedaron sin ninguna función vigente, con auditoría `origenInterno`. Verificar con los escenarios de "El cierre del grupo revoca invitaciones pendientes".
- [x] 4.3 `personas` se suscribe a `DistritoCerrado` y termina el cargo de comisionado. Verificar con un test de servicio.
- [x] 4.4 La asignación de un cargo de grupo exige pertenencia vigente en ese grupo, de cualquier categoría. Verificar con los escenarios de "Los cargos de grupo exigen pertenecer al grupo".
- [x] 4.5 `salidas` se suscribe a `GrupoCerrado` y anula borradores y emitidos. Verificar con un test: el emitido queda anulado y el firmado no cambia.
- [x] 4.6 Afiliación con un grupo cerrado y reabierto. Verificar con `afiliacion/test/servicio.test.ts` que no declara mientras estuvo cerrado y que declara después de reabrir.

## 5. Distrito del permiso y del reporte

- [x] 5.1 `permisos.distrito_id`, migración que completa los emitidos, firmados y anulados, y `emitir` que lo guarda. Los firmantes usan ese distrito. Verificar con los escenarios de "Firmantes" de `specs/salidas`.
- [x] 5.2 `armarReporteDeCobranza` resuelve el distrito por fecha y cuenta grupos únicos en el total. Verificar con tests puros en `tesoreria/test` de los dos escenarios de `specs/tesoreria`.

## 6. Puesta en marcha

- [x] 6.1 `ponerEnMarcha` en `personas`: abre la primera unidad, crea o reutiliza la ficha, crea la pertenencia de dirigente y el cargo de jefatura, con auditoría. Rechaza grupos con jefe vigente y personas de otro grupo. Verificar con tests de los escenarios de "Poner en marcha un grupo".
- [x] 6.2 `auth` permite que Administración diocesana invite a un jefe de grupo vigente. Verificar con un test de la política de emisión.
- [x] 6.3 Mutation, `ACCIONES_AUDITADAS`, schema y codegen. Verificar `bun run check`.

## 7. Web

- [x] 7.1 Administración de la estructura desde el directorio (`Estructura.tsx`), visible sólo con `puedeAdministrarEstructura`: crear, cerrar, reabrir y corregir distritos y grupos, y pasar un grupo de distrito. Verificar a 375px con el demo, cerrando y reabriendo un grupo.
- [ ] 7.2 Pantalla implementada: puesta en marcha de un grupo vacío con primera unidad, jefatura y enlace de activación; al reabrir, lista de unidades históricas para reabrir de a una. Falta verificar a 375px poniendo en marcha un grupo nuevo.
- [ ] 7.3 Pantalla implementada en `/grupos/:id/unidades` debajo de Más: abrir, cerrar, reabrir y renombrar unidades, con el motivo cuando cerrar se rechaza. Falta verificar a 375px renombrando una "Tropa scout" del demo.
- [x] 7.4 Separar en la web la creación de distritos y grupos en pantallas propias: `Crear grupo` desde cada distrito abierto, con ese distrito fijado; `Crear distrito` desde una acción secundaria de Estructura. Verificado en demo a 320px: se crean y el grupo queda en el distrito de contexto.
- [x] 7.5 Mover la administración de distrito y grupo a pantallas propias: corrección de zona/nombre, pase de distrito y cierre/reapertura fuera de las filas del directorio. Verificado en demo a 320px: corrección, pase, cierre y reapertura operan sobre la entidad mostrada; las reaperturas el mismo día se rechazan como corresponde.
- [x] 7.6 Mover los formularios de abrir y renombrar unidades a pantallas propias; mantener cerrar/reabrir como acciones puntuales en la lista. Verificado en demo a 320px: abrir, renombrar y cerrar actualizan la lista; reabrir el mismo día muestra el rechazo esperado.
- [x] 7.7 En `AdministrarGrupo`, permitir generar y compartir el enlace de activación de la jefatura vigente, incluso después de completar la puesta en marcha. Verificado en demo con la jefatura de un grupo existente: generó el enlace y mostró la opción de compartir.

## 8. Mobile

- [ ] 8.1 Las pantallas y formularios de estructura, puesta en marcha y unidades tienen su gemela con las piezas de `apps/mobile/src/ui.tsx`. Falta verificar en Expo comparando lado a lado con la web angosta.
- [ ] 8.2 Separar en mobile los flujos de crear distrito y grupo, iniciando el grupo desde un distrito abierto y sin volver a elegirlo. Verificar en Expo que ambas pantallas vuelven a Estructura y conservan el distrito de origen.
- [ ] 8.3 Mover la administración de distrito y grupo a pantallas mobile propias. Verificar en Expo que corrección, pase y cierre/reapertura operan sobre la entidad elegida.
- [ ] 8.4 Mover abrir y renombrar unidad a pantallas mobile propias; mantener cerrar/reabrir como acciones puntuales en la lista. Verificar en Expo que las rutas conservan el grupo y al volver la lista refleja los cambios.
- [ ] 8.5 En Administración de grupo mobile, permitir generar y compartir el enlace de activación de la jefatura vigente. Verificar en Expo que abre la hoja nativa de compartir.

## 9. Cierre

- [x] 9.1 `packages/demo` siembra un grupo cerrado con historia, un grupo que cambió de distrito y Administración diocesana con sesión. Verificado en `packages/demo/test/escenario.test.ts` y con el backend demo arrancando y respondiendo en `/health`.
- [x] 9.2 Actualizar `CLAUDE.md` (sale la deuda del cierre de grupo y la de unidades que no se abren desde pantalla) y `docs/arquitectura.md` (eventos de cierre, historia de distritos). Verificar `bun run check` verde.
