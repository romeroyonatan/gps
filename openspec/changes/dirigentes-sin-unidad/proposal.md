# Proposal

## Why

Una persona puede ser dirigente del grupo sin trabajar en una unidad concreta. GPS exige asignarle una en el alta, lo que deja afuera 14 altas de Brújula que dicen «Activo» y «Ninguna».

## What Changes

- Permitir un dirigente activo sin unidad en el alta, la nómina y la ficha. No se cambia su categoría ni se inventa una rama.
- Permitir asignar o quitar la unidad desde su ficha conservando el historial, los cargos y la Secretaría.
- En Salidas, permitir agregar manualmente al dirigente sin unidad, sin sumarlo por elegir una rama o unidad para la salida.
- Importar `Activo` con rama `Ninguna` sin unidad si cumple las demás reglas. No interpretar `Todas las Ramas` como lo mismo ni admitir beneficiarios sin unidad en este cambio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `unidades`: pertenencia activa sin unidad, cambios de asignación y tratamiento en el importador.
- `salidas`: elegibilidad y selección de dirigentes sin unidad.

## Impact

Validación y cambio de unidad en `personas`, inputs GraphQL y tipos del cliente, alta, ficha y nómina en web y mobile, selección de participantes e importador de Brújula. No cambia la ceremonia de pases, la admisión de adherentes ni las reglas de afiliación por categoría.
