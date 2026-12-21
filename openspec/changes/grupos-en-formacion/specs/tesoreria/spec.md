# Tesorería de grupos en formación

## MODIFIED Requirements

### Requirement: Registro de pagos externos
El sistema SHALL permitir registrar para un grupo reconocido un pago externo con fecha efectiva, importe positivo en pesos enteros, medio de pago, referencia opcional y observación opcional. Los medios iniciales SHALL ser transferencia, efectivo y otro. MUST NOT registrar pagos para grupos en formación ni con fecha efectiva anterior al reconocimiento.

#### Scenario: Pago parcial
- **WHEN** un grupo debe 200000 pesos y Tesorería registra un pago de 50000 pesos
- **THEN** la cuenta registra el pago y muestra un saldo deudor de 150000 pesos

#### Scenario: Pago total
- **WHEN** el pago registrado equivale al saldo deudor
- **THEN** la cuenta queda con saldo cero

#### Scenario: Pago superior a la deuda
- **WHEN** el pago registrado supera el saldo deudor
- **THEN** el sistema acepta el pago y muestra la diferencia como saldo a favor

#### Scenario: Importe inválido
- **WHEN** se intenta registrar un pago con importe cero, negativo o fraccionario
- **THEN** el sistema rechaza el pago sin agregar movimientos

#### Scenario: Pago durante la formación
- **WHEN** se intenta registrar un pago efectivo durante la formación de un grupo, aun si ya fue reconocido al cargar el pago
- **THEN** Tesorería rechaza el pago sin agregar movimientos

### Requirement: Resumen de cuentas de grupos
El sistema SHALL mostrar todos los grupos reconocidos conocidos con su saldo corriente y SHALL ofrecer filtros rápidos para grupos con deuda, con saldo a favor y con saldo cero. Que un grupo siga en formación MUST NOT presentarse como si tuviera una cuenta con saldo cero.

#### Scenario: Ver todos los grupos
- **WHEN** Tesorería abre su pantalla principal sin seleccionar un filtro
- **THEN** el sistema muestra todos los grupos reconocidos, incluidos aquellos sin movimientos, con su saldo correspondiente

#### Scenario: Filtrar grupos con deuda
- **WHEN** Tesorería selecciona el filtro de grupos con deuda
- **THEN** el sistema muestra únicamente grupos cuyo saldo es deudor

#### Scenario: Filtrar grupos con saldo a favor
- **WHEN** Tesorería selecciona el filtro de grupos con saldo a favor
- **THEN** el sistema muestra únicamente grupos cuyo saldo favorece al grupo

#### Scenario: Filtrar grupos con saldo cero
- **WHEN** Tesorería selecciona el filtro de saldo cero
- **THEN** el sistema muestra únicamente grupos sin deuda ni crédito que ya fueron reconocidos

#### Scenario: Grupo que todavía está en formación
- **WHEN** Tesorería consulta las cuentas de la diócesis
- **THEN** el grupo en formación no aparece como cuenta operable; tras su reconocimiento aparece con saldo cero si no tiene movimientos
