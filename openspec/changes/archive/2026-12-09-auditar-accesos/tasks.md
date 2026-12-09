## 1. Acciones propias

- [x] 1.1 `auditoria.listar` excluye los eventos cuyo actor es quien consulta, salvo con elevación. Verificar con tests de servicio de los escenarios de "La consulta respeta el ámbito y la elevación", y un test de `exportar-auditoria` que el archivo tampoco las tiene.

## 2. Inicios de sesión

- [x] 2.1 `registrarEvento` de `auth` acepta el grupo; `completarLogin` y la activación registran `sesion.iniciar` con proveedor, plataforma y grupo vigente; la identidad no vinculada registra `sesion.iniciar` rechazado sin actor. `sesion.revocar` suma el grupo. Verificar con tests de servicio de los escenarios de "Inicios de sesión".

## 3. Lecturas

- [x] 3.1 Registro de lecturas con agrupación de diez minutos por actor, acción y entidad, en memoria y con la hora de `core.reloj`, que no recuerda los registros fallidos. Verificar con tests: dos consultas seguidas dejan un evento, una a los once minutos deja otro, y un registro que falla hace fallar la consulta.
- [x] 3.2 `personas`: query `persona(personaId)` con `persona.consultar` y `personas(grupoId)` con `personas.listar`. Verificar con tests de servicio del escenario "Ficha" y del de la nómina.
- [x] 3.3 `afiliacion`, `salidas` y `tesoreria`: `nomina.exportar`, `permiso.consultar` en la query `permiso`, `permiso.pdf`, `cuenta.consultar` y `cuentas.consultar`; `auditoria`: `auditoria.consultar` con los filtros. Verificar con tests de servicio de cada uno, incluido que el evento no copia datos.
- [x] 3.4 Esquema, `bun run schema` y codegen. Verificar `bun run check`.

## 4. Pantallas

- [x] 4.1 La ficha de persona en web y mobile pide `persona(personaId)`. Verificar a 375px y en Expo que la ficha se ve igual, que muestra `Cargando` hasta que llega su propia consulta aunque se venga de la Nómina, y que la auditoría de otra persona del grupo muestra la consulta.

## 5. Cierre

- [x] 5.1 Actualizar `CLAUDE.md` (la auditoría registra lecturas de datos personales e inicios de sesión; nadie ve sus propias acciones salvo el elevado; cómo registra una lectura un módulo nuevo) y `docs/arquitectura.md`. Verificar `bun run check` verde.
