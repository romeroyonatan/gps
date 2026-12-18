# Tasks

## 1. Pertenencia de dirigente

- [ ] 1.1 Admitir un alta `activo` sin unidad en el dominio y el servicio. Probar que conserva categoría y funciones, que un beneficiario sin unidad sigue rechazándose y que no se acepta una unidad ajena o cerrada.
- [ ] 1.2 Permitir asignar y quitar unidad en `cambiarDeUnidad`. Probar el historial por fecha, los cargos y equipos intactos, la auditoría en la misma transacción y el rechazo fuera del alcance o sin cambio efectivo.
- [ ] 1.3 Hacer nullable el destino en GraphQL conservando la distinción entre `null` e invocación sin destino. Regenerar esquema y tipos; verificar por la API que no se quita una unidad al omitir el argumento.

## 2. Nómina y Salidas

- [ ] 2.1 Mostrar «Sin unidad» en el alta y la ficha para dirigentes y conservarlos visibles en la nómina. Verificar a 375px y en Expo el alta sin unidad y el cambio en ambos sentidos sin mostrar la opción para un beneficiario.
- [ ] 2.2 Probar Salidas con un dirigente sin unidad: puede agregarse manualmente y ser responsable, no se suma al elegir una unidad y no se puede agregar el de otro grupo.

## 3. Importación

- [ ] 3.1 Mapear `Activo` + `Ninguna` sin unidad y documentar el alcance. Probar con CSV sintéticos que simulación y base conservan al dirigente en su grupo y que siguen pendientes `Todas las Ramas` y el beneficiario sin unidad.
- [ ] 3.2 Correr `bun run check` y abrir con GPS una SQLite generada con este caso, verificando nómina, ficha, historial de unidad y un permiso de salida.
