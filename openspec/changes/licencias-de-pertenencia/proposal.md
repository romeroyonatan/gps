# Proposal

## Why

Brújula distingue una licencia de una baja. GPS no puede representar esa pausa sin contar a la persona como activa para todo o dar por terminada su pertenencia.

## What Changes

- Registrar y levantar una licencia del grupo. La persona conserva ficha, categoría, unidad y cargos, y queda visible como «En licencia» en el padrón autorizado.
- Excluirla de afiliación y de nuevas selecciones de participantes de Salidas en las fechas cubiertas. No alterar declaraciones ni permisos ya emitidos.
- Suspender el ejercicio de todos sus roles de ese grupo durante la licencia, incluidas firmas. Al levantarla sólo vuelven las funciones que todavía correspondan; no se revocan la sesión ni cargos de otros ámbitos.
- Importar `En Licencia` como pertenencia con licencia observada en la fecha del backup, sin deducir cuándo empezó. Hay 35 filas en grupos ya importados y 12 bajo «Grupos Inactivos» que siguen requiriendo revisión del grupo.

## Capabilities

### New Capabilities

- `licencias-de-pertenencia`: gestión, padrón, afiliación e importación de licencias de grupo.

### Modified Capabilities

- `autorizacion-organizativa`: suspensión y recuperación de roles efectivos del grupo, sin remover el nombramiento.
- `salidas`: elegibilidad y firma durante la licencia, manteniendo documentos emitidos.

## Impact

`personas`, alcance de sesión, Afiliación, Salidas, GraphQL, apps web y mobile e importador de Brújula. Es un cambio independiente que usa el fin de pertenencia de `ciclo-de-la-pertenencia` para no arrastrar licencias tras una baja; no agrega motivos de licencia ni modifica la operación de reincorporación.
