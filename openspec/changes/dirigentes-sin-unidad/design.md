# Design

## Context

`pertenencias.unidad_id` ya admite `NULL` para adherentes. `validarIngreso` exige unidad para beneficiarios y activos; `cambiarDeUnidad` ya conserva los períodos de un dirigente. En Salidas, elegir una unidad suma a sus integrantes y deja a quien no tiene unidad como candidato manual.

## Goals / Non-Goals

**Goals:** Reutilizar la pertenencia, la trazabilidad y el flujo de permisos existentes para un dirigente del grupo que no tiene unidad.

**Non-Goals:** Unidades ficticias, pertenecer a varias unidades simultáneamente, inferir qué significa «Todas las Ramas», cambiar la condición de los beneficiarios o cambiar las reglas de la ceremonia y del traslado entre grupos.

## Decisions

- **Ausencia de unidad, no una entidad nueva.** Mantener categoría `activo` y `unidadId: null`; la rama se deriva sólo si hay unidad. Aplicar la misma validación en alta y pantallas. No crear una unidad «General» ni convertir al dirigente en adherente, porque ambas opciones cambian lo que GPS registra y lo que muestran las salidas.
- **La ficha usa el mismo cambio de unidad.** Admitir `null` explícito como destino y distinguirlo de un argumento ausente. Validar fechas, alcance y pertenencia de la unidad si existe; rechazar repetir el mismo valor, incluido `null`. Usar la transacción y la auditoría actuales para cerrar el tramo y abrir otro, sin tocar la persona, sus cargos ni sus equipos.
- **Candidato no equivale a participante.** Mantener la distinción del borrador: la lista de candidatos admite al dirigente sin unidad, pero el alta automática por unidad sólo considera integrantes de la unidad elegida. El criterio de responsable sigue usando su categoría de dirigente. No se tocan permisos ya emitidos ni la elegibilidad del resto.
- **La entrada de Brújula usa una equivalencia estrecha.** Sólo `Activo` con rama `Ninguna` se interpreta como dirigente sin unidad. Fuera de ese caso se mantienen las reglas y el reporte actuales. La simulación y la base usan el mismo resultado de validación.

## Risks / Trade-offs

- [Una pantalla presupone que todo dirigente tiene unidad] → Regenerar tipos tras ampliar la mutation y verificar el alta, la ficha, la nómina y la selección de participantes con y sin unidad.
- [Cambios en curso a los flujos de pertenencia] → No cambiar el contrato de los pases o del cambio de categoría en esos OpenSpec. Al integrarlos, comprobar que la validación compartida no relaje sus requisitos específicos de destino.

## Migration Plan

No hay migración de tabla ni modificación de períodos existentes. Los clientes deben conocer el destino nulo antes de ofrecer la opción. Un rollback hacia una versión que no permite gestionar esos dirigentes exige preservar los nuevos períodos; no asignarles una unidad ficticia para volver atrás.
