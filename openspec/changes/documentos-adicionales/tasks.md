# Tasks

## 1. Identidad documental

- [ ] 1.1 Ampliar el catálogo y la validación de Personas. Probar los tres tipos, números inválidos, separadores, ceros iniciales y las reglas actuales de DNI y pasaporte.
- [ ] 1.2 Probar altas y correcciones de los tipos nuevos en el servicio, con auditoría: se conserva el ID y la pertenencia; el mismo par tipo–número se rechaza y el mismo número con otro tipo no duplica ese par.

## 2. API y presentación

- [ ] 2.1 Regenerar el esquema y los tipos del cliente y probar que el enum compuesto de Personas y Afiliación admite los tipos nuevos. Verificar en alta y ficha de web a 375px y de mobile que se elige y se muestra la etiqueta correcta.
- [ ] 2.2 Mostrar la etiqueta del tipo donde corresponda en nóminas, participantes, responsables y actas de salida. Probar una emisión con el nuevo tipo y que corregir luego la ficha no modifique la copia ni el hash del permiso ya emitido.

## 3. Importación

- [ ] 3.1 Mapear sólo los tres rótulos de origen y documentar por qué «Documento Extranjero» no se carga. Con CSV sintéticos, verificar que los tipos nuevos entran sin recodificarse, que los duplicados siguen en revisión y que el reporte del tipo genérico no lleva números de documento.
- [ ] 3.2 Correr `bun run check` y abrir con GPS una SQLite generada con cada tipo nuevo; verificar la ficha y la nómina sin tocar datos reales.
