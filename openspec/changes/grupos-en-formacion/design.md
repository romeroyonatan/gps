# Design

## Context

El grupo ya se referencia por `id`; el número, único en toda la diócesis, es obligatorio en SQLite y GraphQL. `administrar-estructura` agrega las operaciones de apertura, cierre y traslado y su historial. Afiliación decide qué declarar por fecha; Salidas usa el distrito y los cargos del grupo para determinar sus firmas. Son reglas distintas: estar en formación no equivale a estar cerrado.

## Goals / Non-Goals

**Goals:** Usar el mismo grupo antes y después del reconocimiento. Separar apertura de elegibilidad contable sin agregar un módulo ni un circuito de firmas.

**Non-Goals:** Grupos sin distrito, números provisorios, renumerar grupos reconocidos o cambiar los permisos de acceso. No se actualiza una base en uso a partir del backup de Brújula.

## Decisions

- **Formación se deriva del número ausente.** `grupos.numero` admite `NULL` y conserva el índice único para números oficiales, incluso de grupos cerrados. `reconocidoDesde` es una fecha de calendario: se escribe sólo al reconocer un E/F. Un grupo preexistente numerado con fecha desconocida conserva su elegibilidad anterior. No se agrega una bandera que pueda contradecir al número ni se usa `0` como sustituto.
- **Primer número, no renumeración.** Dos acciones explícitas, crear en formación y reconocer, reutilizan la política de `administrar-estructura`. La creación usa la misma apertura y adscripción al distrito que la de un grupo numerado. El reconocimiento actualiza sólo al grupo abierto cuyo número sigue siendo nulo; el índice resuelve números repetidos aun con pedidos simultáneos. Se usa `core.reloj` y se auditan las dos escrituras en su transacción. No se recrean filas dependientes ni se dispara una afiliación al reconocer.
- **El número nullable cruza la API.** Se regenera el esquema y el cliente. Una etiqueta compartida en `estructura/dominio` identifica al grupo con número o como «En formación». Se aplica en directorio, ficha, cambio de rol, nómina, auditoría y documentos. El PDF se genera con la etiqueta a la emisión: al reconocer, no se vuelve a renderizar el PDF original ni se modifica su hash. La exportación de nómina usa el ID en el nombre de archivo cuando no hay número.
- **Apertura y reconocimiento se consultan por separado.** Afiliación usa el reconocimiento a la fecha de corte además de los períodos abiertos. Tesorería deja fuera del resumen las cuentas todavía no habilitadas y comprueba el reconocimiento a la fecha efectiva en el registro de pagos. Esto mantiene el número no nulo del resumen de Tesorería y conserva las cuentas históricas de grupos numerados cerrados. Salidas y los permisos de padrón siguen usando grupo abierto, distrito y cargos, no elegibilidad contable.
- **Correspondencia explícita para E/F.** El importador recibe una lista local de correspondencias de archivo a nombre y distrito, confirmadas por quien opera la migración. Verifica que el archivo esté en el backup y que el distrito exista y esté abierto; no toma una clave `E_F` ni el orden del texto como evidencia del distrito. Simulación y generación usan la misma selección y el reporte existente. La base nueva registra también la apertura y el distrito inicial con el mecanismo de `administrar-estructura`.

## Risks / Trade-offs

- [Un consumidor presupone `numero` no nulo] → Regenerar tipos y revisar web, mobile, PDFs, nombres de archivo y reportes juntos.
- [Se cobra por un período anterior al reconocimiento] → Probar antes, en el día y después del reconocimiento usando la fecha del hecho, no el estado actual.
- [Se importa un E/F en el distrito equivocado] → Exigir mapeo confirmado, reportar los casos sin resolver y probar con datos sintéticos; no versionar el backup ni la lista operativa.

## Migration Plan

Aplicar después de `administrar-estructura`. Reconstruir `grupos` para permitir `NULL`, comprobando que los IDs, números existentes, unidades y el historial de distritos y aperturas sigan intactos con `foreign_key_check`. Desplegar API y consumidores juntos. Si ya se dieron de alta E/F, volver al esquema anterior exige restaurar el respaldo previo; nunca convertirlos a un número ficticio para que la migración inversa pase.
