# Proposal

## Why

GPS sólo admite DNI y pasaporte. El padrón de Brújula también contiene cédulas y libretas de enrolamiento que no corresponde convertir a DNI para poder importarlas.

## What Changes

- Admitir Cédula de identidad, Cédula de identidad de Paraguay y Libreta de Enrolamiento en alta, edición e importación, sin cambiar las validaciones de DNI y pasaporte.
- Mantener la unicidad por tipo y número normalizado; conservar el tipo real en ficha, nómina y documentos que lo muestran.
- Mantener «Documento Extranjero» en revisión hasta saber qué identificación representa. No agregar un tipo comodín ni deducir el emisor a partir de la nacionalidad.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `personas`: tipos de documento adicionales, sus reglas y su tratamiento al migrar el padrón.

## Impact

Catálogo y validación de `personas`, enum GraphQL y tipos de cliente, alta y ficha en web y mobile, documentos de Afiliación y Salidas, e importador de Brújula. La base guarda el tipo como texto; los documentos existentes no se recodifican. El cambio permite revisar para importación las 9 filas con un tipo identificado; las 15 etiquetadas como «Documento Extranjero» quedan fuera de este alcance.
