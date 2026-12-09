## ADDED Requirements

### Requirement: Pase dentro de la misma rama
La jefatura y la Secretaría del grupo SHALL poder pasar, en una misma operación, a uno o
varios beneficiarios a otra unidad abierta de su misma rama en el grupo. Cada pase cierra la
pertenencia vigente la víspera de la fecha y abre otra en la unidad destino, con la misma
categoría. La operación MUST aplicar todos los pases o ninguno, y la fecha sigue las mismas
reglas que el pase de unidad.

#### Scenario: Vaciar una tropa
- **WHEN** se pasa a los doce scouts de la Tropa scout "San Jorge" a la Tropa scout "Santa Juana"
- **THEN** quedan todos en "Santa Juana" como beneficiarios y "San Jorge" queda vacía

#### Scenario: Otra rama
- **WHEN** se pide el pase de un scout a la Manada por esta vía
- **THEN** el sistema rechaza la operación: el cambio de rama es la ceremonia de pases

#### Scenario: Uno falla, no pasa ninguno
- **WHEN** en un lote de tres uno ya no está en la unidad de origen
- **THEN** el sistema rechaza la operación y ninguno cambia de unidad

#### Scenario: Dirigente
- **WHEN** se incluye a un dirigente en el lote
- **THEN** el sistema rechaza la operación: los dirigentes cambian de unidad desde su ficha
