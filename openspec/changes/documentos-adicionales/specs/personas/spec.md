# Tipos de documento adicionales

## ADDED Requirements

### Requirement: Identificar a una persona con cédula o libreta
El alta y la corrección de ficha SHALL admitir Cédula de identidad, Cédula de identidad de Paraguay y Libreta de Enrolamiento como tipos distintos. El número normalizado MUST contener sólo dígitos y no ser sólo ceros; SHALL conservar sus ceros iniciales. Las reglas de DNI y pasaporte MUST permanecer sin cambios.

#### Scenario: Alta con cédula paraguaya
- **WHEN** la jefatura carga una cédula de Paraguay con un número escrito con separadores
- **THEN** se conserva el tipo y se guarda el número sin separadores ni pérdida de ceros iniciales

#### Scenario: Corregir el tipo de documento
- **WHEN** Secretaría corrige el documento de la ficha a una libreta válida que nadie más tiene
- **THEN** la ficha conserva su identidad y pertenencia y muestra el tipo corregido

#### Scenario: Número inválido para una cédula
- **WHEN** el número de cédula contiene letras o queda vacío al normalizarlo
- **THEN** el alta o la corrección se rechaza indicando el campo

### Requirement: Distinguir documentos que comparten número
La identidad documental SHALL seguir usando el par de tipo y número normalizado. El sistema MUST NOT fusionar personas ni recodificar el tipo sólo porque coincida el número.

#### Scenario: Duplicado del mismo tipo
- **WHEN** se intenta dar de alta el mismo número para el mismo tipo, con otros separadores
- **THEN** la ficha no se duplica

#### Scenario: Mismo número, tipos distintos
- **WHEN** dos personas presentan una libreta y un DNI con el mismo número
- **THEN** cada ficha conserva su tipo; no se toma el número como identidad compartida

### Requirement: Mostrar el tipo de documento registrado
La ficha, la nómina y los documentos generados que indiquen tipo de documento SHALL usar la etiqueta del tipo registrado. Corregir una ficha MUST NOT reescribir las declaraciones ni los permisos que ya conservaron su copia del documento.

#### Scenario: Nómina con cédula
- **WHEN** se consulta o exporta una nómina que incluye una persona con cédula paraguaya
- **THEN** el documento se identifica como cédula paraguaya, no como DNI

#### Scenario: Corrección después de emitir
- **WHEN** se corrige un tipo de documento después de emitir un permiso o guardar una declaración
- **THEN** esos documentos conservan el dato con el que se emitieron

### Requirement: Importar tipos de documento identificados
La importación de Brújula SHALL reconocer esos tres tipos por sus etiquetas de origen y validar los números con las mismas reglas del padrón. Un valor genérico como «Documento Extranjero» MUST quedar en revisión sin inferir el tipo ni el emisor.

#### Scenario: Libreta de enrolamiento en el backup
- **WHEN** se importa una fila de alta sin otros conflictos con una libreta válida
- **THEN** se incorpora con el tipo Libreta de Enrolamiento

#### Scenario: Origen genérico
- **WHEN** una fila indica «Documento Extranjero» aunque su número parezca un DNI
- **THEN** el reporte la deja en revisión y no se crea una ficha a partir de esa fila
