# Tasks

## 1. Estructura

- [ ] 1.1 Sobre `administrar-estructura`, migrar `grupos.numero` a nullable y guardar `reconocidoDesde`. Probar desde una base con grupos numerados, unidades y períodos: mismos IDs y referencias, varios E/F sin número y números asignados únicos.
- [ ] 1.2 Agregar la creación en formación y el reconocimiento con auditoría y la política de Administración diocesana. Probar cambios atómicos, distrito cerrado, actor sin permiso, número ocupado por un grupo cerrado, reconocimiento repetido y conservación de pertenencias, cargos e historial.
- [ ] 1.3 Publicar las acciones y el número nullable en GraphQL; regenerar esquema y tipos. Probar que la consulta sólo omite el número de un E/F y que Administración puede reconocerlo sin cambiar su ID.

## 2. Operación de un grupo en formación

- [ ] 2.1 Usar la etiqueta de grupo en el permiso de salida. Probar una salida propia con las tres firmas y un permiso vinculado a un evento; al reconocer el grupo, verificar que el PDF emitido, su hash y las firmas anteriores sigan intactos.
- [ ] 2.2 Mostrar «En formación» en web y mobile, y permitir que Administración cree y reconozca el grupo desde Estructura. Verificar a 375px y en Expo el directorio, la ficha, el conmutador de rol, la nómina y la auditoría; comprobar que no se imprime `null` como número.
- [ ] 2.3 Adaptar la exportación de la nómina en PDF y XLSX. Probar la etiqueta y el nombre de archivo sin número, y verificar que un comisionado no pueda descargar el padrón por su sola función de distrito.

## 3. Afiliación y Tesorería

- [ ] 3.1 Filtrar las declaraciones por apertura y reconocimiento a la fecha de corte, tanto en el barrido como en la declaración por grupo. Probar antes y desde el reconocimiento: ni declaración ni cargo previo, sin cambiar el resultado para grupos numerados existentes.
- [ ] 3.2 Excluir E/F de las cuentas operables y validar el pago contra su fecha efectiva. Probar el rechazo por la API antes del reconocimiento, el alta de la cuenta desde ese día y la conservación de cuentas numeradas cerradas.

## 4. Importación

- [ ] 4.1 Agregar la correspondencia explícita de CSV, nombre y distrito abierto al importador y documentar cómo confirmar el mapeo. Probar con archivos sintéticos que la simulación y la base coincidan, que el E/F quede sin número y con apertura y distrito inicial, y que no se cree un grupo inactivo ni uno sin destino confirmado. Mantener el original y la base en uso intactos.
- [ ] 4.2 Correr `bun run check` e importar un backup sintético en una SQLite nueva. Abrirla con GPS, verificar `foreign_key_check` y recorrer un E/F desde la nómina y el permiso emitido hasta su reconocimiento y primera declaración elegible.
