# Tasks

## 1. Licencia en Personas

- [ ] 1.1 Tras `ciclo-de-la-pertenencia`, agregar períodos de licencia por persona y grupo. Probar migración sin cambiar pertenencias existentes, fechas inclusivas y restricción de una licencia abierta.
- [ ] 1.2 Registrar y levantar licencias con `Core.reloj`, autorización y auditoría transaccional. Probar otro ámbito, licencia duplicada, regreso, anulación el mismo día y recuperación por el administrador elevado si no queda autoridad de grupo.
- [ ] 1.3 Cerrar la licencia cuando termina la pertenencia al grupo. Probar baja, cierre de grupo y reincorporación, y comprobar que un cambio de unidad o categoría no la levanta. Cubrir el fin de pertenencia por pase al integrar ese flujo.
- [ ] 1.4 Publicar estado y acciones en GraphQL y regenerar esquema y cliente. Agregar «En licencia» a nómina y ficha, con las acciones habilitadas sólo para quienes corresponda. Verificar a 375px y en Expo y comprobar que el padrón conserva las restricciones de lectura.

## 2. Roles y selección por fecha

- [ ] 2.1 Suspender las funciones del grupo en `funcionesVigentes`. Probar con la misma sesión el corte al siguiente pedido, la conservación de funciones distritales o diocesanas y el regreso sin recuperar cargos vencidos ni revocados.
- [ ] 2.2 Aplicar la exclusión de afiliación según la fecha declarada. Probar barrido y declaración por grupo antes, durante y después de la licencia, y que no se alteran declaraciones ni cargos anteriores.
- [ ] 2.3 Filtrar participantes según la fecha de inicio en selección de unidades, alta manual, emisión y actas. Probar un borrador seleccionado antes de la licencia, una incorporación rechazada y un permiso emitido que no cambia.
- [ ] 2.4 Resolver firmantes de grupo habilitados a la fecha de registro. Probar firmas en app y en papel durante una licencia, estado pendiente sin firmante disponible, conservación de firmas anteriores y nueva firma tras el regreso si el cargo sigue vigente.

## 3. Importación

- [ ] 3.1 Importar una pertenencia y una licencia observada al corte, en la misma transacción auditada. Documentar el alcance y probar con CSV sintéticos una alta normal, una licencia válida, un documento en conflicto y una licencia sin grupo confirmado.
- [ ] 3.2 Correr `bun run check` y verificar en una SQLite nueva de prueba que un integrante importado en licencia figura en el padrón y no entra en afiliación ni en la nómina de una salida al corte.
