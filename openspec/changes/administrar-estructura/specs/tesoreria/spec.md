## ADDED Requirements

### Requirement: Reporte de cobranza por distrito según la fecha
El reporte de cobranza SHALL atribuir cada declaración y cada movimiento al distrito en que
estaba el grupo en la fecha de ese hecho. Pasar un grupo de distrito MUST NOT cambiar los
importes atribuidos a fechas anteriores. Un grupo que estuvo en dos distritos en un mismo
período SHALL figurar en los dos y MUST contarse una sola vez en el total de la diócesis.

#### Scenario: Pago anterior al pase
- **WHEN** el grupo 42 pagó en abril estando en el distrito 1 y en junio pasó al distrito 3
- **THEN** el pago de abril sigue sumando en el distrito 1

#### Scenario: Grupo en dos distritos
- **WHEN** el grupo 42 tiene movimientos del período en el distrito 1 y en el distrito 3
- **THEN** aparece en los dos distritos y el total de la diócesis lo cuenta como un grupo
