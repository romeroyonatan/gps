## 1. Módulo

- [ ] 1.1 Crear `packages/notificaciones` copiando `packages/sistema`, con `accesoAlModulo` para cualquier persona con sesión, y sumarlo a `services/backend/src/modules.ts`. Verificar `bun run check` con el módulo vacío.
- [ ] 1.2 `dominio`: modelo, estado derivado (pendiente, resuelta, vencida) y clave de orden. Verificar con tests puros de cada estado y del orden de la spec, incluida la acción leída que no baja.
- [ ] 1.3 Tablas `notificaciones` (con `UNIQUE (clave)`) y `lecturas`, migración y `migraciones.ts`. Verificar con el test de migraciones.
- [ ] 1.4 `publico.ts` con `avisar` y `resolver` sincrónicos sobre la transacción recibida. Verificar con tests de servicio: avisar dos veces la misma clave no duplica, y resolver por prefijo cierra todas.
- [ ] 1.5 Bandeja filtrada por las funciones del `Actor`, páginas de veinte, contador, y marcar leída o no leída. Verificar con tests de los escenarios de "Destinatarios por función", "Lectura individual" y "Páginas de veinte".
- [ ] 1.6 Esquema GraphQL, lista de mutations exentas de auditoría en `services/backend/src/auditoria.ts` con su motivo y el test de inventario que la controla. `bun run schema` y codegen. Verificar `bun run check`.

## 2. Tiempo real

- [ ] 2.1 `alCambiar(listener)` en `publico.ts`, y `avisar` y `resolver` encolan la señal con `queueMicrotask`. Verificar con un test de servicio: la señal llega después del commit con el tema del destinatario.
- [ ] 2.2 Endpoint de WebSocket en `services/backend` sobre `Bun.serve`, autenticado con cookie o bearer, que suscribe el socket a los temas de las funciones del `Actor` y publica las señales. Verificar con un test de integración: un socket del comisionado recibe la señal al emitirse un permiso de su distrito y uno de otro distrito no; una conexión sin sesión se rechaza.
- [ ] 2.3 Hook en `packages/api` que abre el socket, reconecta con espera creciente e invalida la bandeja y el contador al recibir una señal o al reconectarse. Verificar con un test del hook con un socket falso.

## 3. Firmas de salida

- [ ] 3.1 Regla en `salidas/dominio`: una firma se registra hasta el día de inicio inclusive. Aplicarla en `firmarEnApp` y `firmarEnPapel`. Verificar con tests del mismo día y del día siguiente.
- [ ] 3.2 `emitir` avisa a los tres firmantes con el distrito guardado en el permiso; las firmas y la anulación resuelven en su transacción. Verificar con tests de servicio de los escenarios de "Aviso a los firmantes", incluido el nuevo comisionado que ve la acción y el cierre del grupo que la resuelve como anulada.

## 4. Web

- [ ] 4.1 Ícono con contador en la cabecera y pantalla `/notificaciones`: lo pendiente arriba con su fecha límite, los informativos sin leer después y el historial al final, cada fila con su enlace y su marca de lectura. Verificar a 375px con el demo, firmando un permiso y viendo que la acción pasa al historial en otra ventana abierta sin recargar.

## 5. Mobile

- [ ] 5.1 Gemela de la cabecera y de la bandeja con las piezas de `apps/mobile/src/ui.tsx`. Verificar en Expo comparando lado a lado con la web angosta.

## 6. Cierre

- [ ] 6.1 `packages/demo` emite un permiso con salida próxima y otro vencido, para que el comisionado del demo tenga una acción pendiente y una vencida. Verificar con `bun run demo`.
- [ ] 6.2 `CLAUDE.md`: el módulo, el WebSocket de señales, la excepción de auditoría de las marcas de lectura y cómo otro módulo avisa y resuelve. `docs/arquitectura.md`. Verificar `bun run check` verde.

## Workflow follow-up

- Implementar después de `administrar-estructura`, del que toma el distrito guardado en el permiso.
