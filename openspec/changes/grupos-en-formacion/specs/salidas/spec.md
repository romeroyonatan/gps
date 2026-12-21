# Salidas de grupos en formación

## ADDED Requirements

### Requirement: Permiso de un grupo en formación
Un grupo en formación abierto SHALL poder tramitar tanto salidas propias como permisos de delegación para eventos de su alcance. SHALL cumplir las mismas reglas de autorización, nómina y firmas que un grupo numerado. Al emitir, el permiso SHALL identificar al grupo por su nombre y la indicación «En formación», sin número provisorio.

#### Scenario: Emitir y firmar sin número
- **WHEN** un grupo en formación emite un permiso válido para una salida propia
- **THEN** el PDF identifica al grupo como «En formación» y el permiso requiere las firmas de su jefatura, su director y el comisionado correspondiente

#### Scenario: Participar en un evento de distrito
- **WHEN** un grupo en formación avisa que va a un evento de su distrito y tramita el permiso vinculado
- **THEN** la organización ve el aviso y el estado del permiso igual que para un grupo numerado

#### Scenario: Reconocimiento posterior a la emisión
- **WHEN** el grupo recibe su número después de emitir un permiso
- **THEN** el PDF emitido, su hash y sus firmas permanecen intactos, y los permisos que se emitan después muestran el número oficial
