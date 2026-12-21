# distritos-y-grupos Specification

## Purpose

El ciclo de vida de los distritos y los grupos de la diócesis: crearlos, cerrarlos,
reabrirlos, corregirlos y pasar un grupo de distrito, conservando la historia de cada uno.

## Requirements

### Requirement: Quién administra distritos y grupos
Crear, cerrar, reabrir y corregir distritos y grupos, pasar un grupo de distrito y ponerlo
en marcha SHALL poder hacerlo sólo Administración diocesana o el administrador elevado. Las
demás funciones, incluido el comisionado de distrito, MUST NOT poder hacerlo.

#### Scenario: Administración crea un grupo
- **WHEN** una integrante de Administración diocesana crea un grupo
- **THEN** la operación se acepta

#### Scenario: Comisionado
- **WHEN** el comisionado de un distrito intenta cerrar un grupo de su distrito
- **THEN** el sistema deniega la operación

#### Scenario: Jefatura de grupo
- **WHEN** la jefatura de un grupo intenta cerrar su propio grupo
- **THEN** el sistema deniega la operación

### Requirement: Crear un distrito
El sistema SHALL permitir crear un distrito con un número y una zona. El número MUST ser
único entre todos los distritos, abiertos o cerrados, y la zona MUST estar presente.

#### Scenario: Distrito nuevo
- **WHEN** Administración crea el distrito 5 con zona "Oeste"
- **THEN** el distrito queda abierto y aparece en el directorio

#### Scenario: Número de un distrito cerrado
- **WHEN** Administración crea un distrito con el número de uno cerrado
- **THEN** el sistema rechaza la creación y ofrece reabrir el distrito cerrado

### Requirement: Cerrar y reabrir un distrito
El sistema SHALL permitir cerrar un distrito sólo si no tiene grupos abiertos. Al cerrarlo,
el cargo de su comisionado MUST terminar la víspera, conservando el historial. El sistema
SHALL permitir reabrir un distrito cerrado, sin restituir a ningún comisionado.

#### Scenario: Distrito con grupos abiertos
- **WHEN** Administración intenta cerrar un distrito que tiene un grupo abierto
- **THEN** el sistema rechaza el cierre

#### Scenario: Cierre
- **WHEN** Administración cierra un distrito sin grupos abiertos
- **THEN** deja de aparecer en el directorio y su comisionado deja de serlo desde ese día

#### Scenario: Reapertura
- **WHEN** Administración reabre un distrito cerrado
- **THEN** vuelve al directorio sin comisionado

### Requirement: Crear un grupo vacío
El sistema SHALL permitir crear un grupo en un distrito abierto, con un número y un nombre,
sin unidades ni personas. El número MUST ser único en toda la diócesis, abiertos y
cerrados incluidos. Si el número es de un grupo cerrado, el sistema MUST rechazar la
creación y ofrecer reabrir ese grupo.

#### Scenario: Grupo nuevo
- **WHEN** Administración crea el grupo 88 en un distrito abierto
- **THEN** el grupo queda abierto, sin unidades, y aparece en el directorio

#### Scenario: Número de un grupo cerrado
- **WHEN** Administración crea un grupo con el número de uno cerrado
- **THEN** el sistema rechaza la creación y ofrece reabrir el grupo cerrado

#### Scenario: Distrito cerrado
- **WHEN** Administración crea un grupo en un distrito cerrado
- **THEN** el sistema rechaza la creación

### Requirement: Corregir distritos y grupos
El sistema SHALL permitir corregir la zona de un distrito y el nombre de un grupo. Los
números MUST NOT poder modificarse, porque identifican al distrito y al grupo.

#### Scenario: Nombre mal cargado
- **WHEN** Administración corrige el nombre de un grupo
- **THEN** el directorio muestra el nombre nuevo

#### Scenario: Número
- **WHEN** se intenta cambiar el número de un grupo
- **THEN** el sistema no ofrece la operación

### Requirement: Cerrar un grupo
El sistema SHALL permitir cerrar un grupo abierto. Al cerrarlo, en la misma operación MUST
terminar la víspera las pertenencias de su gente, sus cargos de grupo y su Secretaría, y
MUST cerrarse sus unidades. Nada se borra: todo queda en el historial. El cierre MUST NOT
bloquearse por trámites en curso: los cancela.

#### Scenario: Cierre con gente
- **WHEN** Administración cierra un grupo con veinte personas
- **THEN** ninguna figura más en el grupo desde ese día, y una consulta a una fecha anterior las sigue mostrando

#### Scenario: Cargos y Secretaría
- **WHEN** se cierra un grupo cuya jefa también integra su Secretaría
- **THEN** pierde ambas funciones y las dos quedan en el historial

#### Scenario: Afiliación posterior
- **WHEN** después del cierre hay una declaración de afiliación
- **THEN** nadie de ese grupo entra en ella

### Requirement: Reabrir un grupo
El sistema SHALL permitir reabrir un grupo cerrado. Reabrirlo MUST NOT devolver a ninguna
persona, cargo ni unidad. El sistema SHALL ofrecer las unidades históricas del grupo para
reabrirlas de a una.

#### Scenario: Reapertura
- **WHEN** Administración reabre un grupo cerrado
- **THEN** el grupo vuelve al directorio sin personas, sin jefatura y sin unidades abiertas, con su número y su historia

#### Scenario: Unidades históricas
- **WHEN** se reabre un grupo que tenía una Manada y una Tropa scout
- **THEN** se ofrecen las dos para reabrir, cada una por separado

### Requirement: Períodos de apertura
El sistema SHALL conservar cada período en que un distrito o un grupo estuvo abierto, y
SHALL responder si estaba abierto en una fecha dada.

#### Scenario: Cerrado y reabierto
- **WHEN** un grupo cerró en 2024 y reabrió en 2026
- **THEN** figura abierto en 2023 y en 2026, y cerrado en 2025

### Requirement: Pasar un grupo de distrito
El sistema SHALL permitir pasar un grupo abierto a otro distrito abierto. El cambio MUST
regir desde el día en que se confirma y MUST NOT ser retroactivo. Sus unidades, su gente y
sus cargos de grupo MUST quedar intactos.

#### Scenario: Pase de distrito
- **WHEN** Administración pasa el grupo 42 del distrito 1 al distrito 3
- **THEN** desde ese día el grupo figura en el distrito 3, con toda su gente

#### Scenario: Alcance del comisionado
- **WHEN** después del pase el comisionado del distrito 1 consulta sus grupos
- **THEN** el grupo 42 ya no está entre ellos, y sí entre los del comisionado del distrito 3

### Requirement: El distrito de un grupo en una fecha
El sistema SHALL responder en qué distrito estaba un grupo en una fecha dada. Pasar un grupo
de distrito MUST NOT cambiar la respuesta para fechas anteriores al pase.

#### Scenario: Antes del pase
- **WHEN** se pregunta el distrito del grupo 42 en una fecha anterior a su pase
- **THEN** la respuesta es el distrito 1

### Requirement: Poner en marcha un grupo
Sobre un grupo sin jefatura vigente, Administración diocesana SHALL poder abrir una unidad y
designar la jefatura de grupo. Si la persona no está registrada, SHALL poder crear su ficha e
incorporarla al grupo en esa misma operación.

#### Scenario: Primera jefatura nueva
- **WHEN** Administración abre la Manada de un grupo vacío y designa como jefa a alguien que no está registrado
- **THEN** la persona queda creada, dirigente de la Manada y jefa del grupo

#### Scenario: Persona registrada sin grupo
- **WHEN** Administración designa como jefe a alguien registrado sin pertenencia vigente
- **THEN** se reutiliza su ficha y se lo incorpora al grupo, sin duplicarlo

#### Scenario: Persona de otro grupo
- **WHEN** Administración designa como jefe a alguien con pertenencia vigente en otro grupo
- **THEN** el sistema rechaza la operación: corresponde un pase entre grupos

#### Scenario: Grupo con jefatura
- **WHEN** Administración intenta designar la jefatura de un grupo que ya tiene jefe vigente
- **THEN** el sistema rechaza la operación: el grupo se autogestiona
