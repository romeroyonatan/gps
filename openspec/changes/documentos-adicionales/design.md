# Design

## Context

`personas/dominio/documentos.ts` define el catálogo y `validaciones.ts` verifica el número. SQLite ya guarda el identificador de tipo como texto; tanto Personas como Afiliación declaran el enum de GraphQL a partir del mismo catálogo. Las etiquetas del export de Brújula distinguen las dos cédulas y la libreta; la etiqueta «Documento Extranjero» no tiene ese nivel de precisión.

## Goals / Non-Goals

**Goals:** Validar todos los caminos de entrada con las mismas reglas y preservar las referencias y las copias históricas del documento.

**Non-Goals:** Nuevo registro de emisores, detectar fraude documental, fusionar fichas automáticamente o cambiar los formatos de los tipos actuales.

## Decisions

- **Un catálogo, tres entradas nuevas.** Mantener separados los identificadores de Cédula de identidad, Cédula de identidad de Paraguay y Libreta de Enrolamiento. Reutilizar la normalización existente y validar que el resultado sea numérico y no todo cero. No usar el rango del DNI como si aplicara a esos tipos, ni convertir el número a entero.
- **Los consumidores muestran el nombre, no el identificador técnico.** Web y mobile reutilizan el catálogo. Donde los documentos de Salidas pasen el identificador a mayúsculas para mostrarlo, usar la etiqueta de dominio al generar documentos nuevos. No tocar el texto canónico de sellado, los PDF emitidos ni las copias de afiliación existentes.
- **Mapeo explícito en el importador.** Agregar sólo los tres rótulos identificados. La detección de conflictos reutiliza el par normalizado. Si una fuente trae tipo sin identificar, se mantiene como pendiente con archivo y registro, sin volcar el número al reporte. El trabajo no modifica la base en uso.

## Risks / Trade-offs

- [Clientes con enums exhaustivos] → Regenerar esquema y tipos y publicar estos clientes junto con el backend.
- [La cédula sin país no tiene un emisor confirmado] → Conservar el tipo tal como se identifica en la fuente. No deducir país a partir del prefijo o del lugar de nacimiento, ni equipararla a una cédula paraguaya.

## Migration Plan

No hace falta migración SQL. Desplegar los lectores del catálogo ampliado antes de cargar los tipos nuevos. Para volver a una versión que desconoce esos valores, primero restaurar o exportar y preservar los registros nuevos; no compensar un rollback cambiándolos a DNI.
