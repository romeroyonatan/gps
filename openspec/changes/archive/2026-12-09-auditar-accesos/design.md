## Context

Ver proposal.md — Why. Lo que condiciona el diseño:

- `core.auditoria.registrar(datos, ejecutor?)` escribe un evento; con `tx` va en la transacción
  del cambio, y sin ella se escribe solo. Las lecturas no tienen transacción propia.
- `auditoria.listar(alcance, filtros)` filtra por los grupos permitidos y por los filtros, y la
  exportación (`services/backend/src/exportar-auditoria.ts`) la recorre entera con el cursor.
  `alcance.esAdministrador` es la elevación vigente.
- `auth` registra la vinculación, las invitaciones, la elevación y el cierre de sesión
  (`sesion.revocar`), pero `completarLogin` crea la sesión sin evento. Ninguno de sus eventos
  lleva grupo.
- La ficha de una persona no tiene query propia: la pantalla pide `personas(grupoId)` —la
  misma que la nómina, la Principal, el plantel y la ceremonia de pases— y elige una.
- La nómina en PDF y XLSX y el PDF del permiso se sirven por HTTP, desde
  `services/backend/src/rutas-de-archivos.ts`, llamando a funciones de los servicios.

## Goals / Non-Goals

**Goals:**
- Que quien revisa no sepa qué de lo suyo quedó registrado.
- Responder «quién miró a esta persona» y «quién entró y cuándo».

**Non-Goals:**
- Registrar el directorio, la bandeja de notificaciones o pantallas sin datos personales.
- Registrar qué campos se vieron: alcanza con qué se consultó.
- Retención o purga de eventos viejos.

## Decisions

**Las acciones propias se excluyen en `listar`, no en la pantalla.** Sin elevación, la consulta
suma `actor_persona_id IS NULL OR actor_persona_id <> :actor`. La exportación pasa por
`listar`, así que hereda la regla. Ocultarlo en la pantalla dejaría los eventos en la respuesta
de la API, a la vista de quien la mire.

**Una lectura se registra en el servicio dueño de los datos, después de autorizar y antes de
devolver.** Sin `tx`: si `registrar` lanza, la consulta lanza y no devuelve nada, que es la
regla «sin registro no hay datos». Va en el servicio y no en un plugin de GraphQL porque las
exportaciones y el PDF van por HTTP, y porque sólo el servicio sabe qué persona o qué grupo se
consultó. Las acciones son `persona.consultar`, `personas.listar`, `nomina.exportar`,
`permiso.consultar`, `permiso.pdf`, `cuenta.consultar`, `cuentas.consultar` y `auditoria.consultar`, con el
resultado `exitoso` y un `resumen` chico: formato, cantidad o filtros, nunca datos.

**Las consultas repetidas se agrupan.** `personas(grupoId)` lo piden la Principal, la nómina,
el plantel y varias pantallas más, y la app vuelve a pedirlo al volver a la pestaña. Un evento
por pedido taparía lo importante. El servicio recuerda, en memoria, el último registro de cada
combinación de actor, acción y entidad, y no vuelve a escribir si pasaron menos de diez
minutos. Es el mismo criterio de memoria del proceso que el límite de búsquedas: un reinicio
hace que la siguiente consulta se registre de nuevo, que es lo seguro. Si el registro falla, la
combinación no se recuerda, así que la próxima consulta lo vuelve a intentar.

**La ficha pide su persona por id.** Query `persona(personaId)` con la misma autorización que la
nómina, que registra `persona.consultar` con la persona como objetivo. La pantalla de la ficha
deja de usar la lista del grupo. La nómina sigue con `personas(grupoId)` y registra el grupo.

La ficha MUST NOT mostrarse primero con lo que la lista del grupo dejó en la memoria del
cliente (`initialData` o `placeholderData` de TanStack Query) y pedirse después: mostraría los
datos de la persona antes de que la consulta quede registrada, y rompería la regla de que sin
registro no hay datos. Mientras llega, la ficha muestra `Cargando`. El atajo de hoy existía
porque `personas(grupoId)` era la única consulta de personas y la ficha aparecía al instante
viniendo de la Nómina; deja de servir con la auditoría de lecturas. El mismo patrón sigue
válido para la pantalla del grupo, que se arma desde el árbol de distritos: el directorio no
tiene datos personales y no se audita.

**El inicio de sesión se registra en `completarLogin` y en la activación.** El evento lleva el
proveedor y la plataforma, y el grupo vigente de la persona, que `auth` ya consulta con
`personas.grupoVigenteDe`. El intento con una identidad no vinculada se registra como
`rechazado`, sin actor ni grupo, con el proveedor nada más: el `subject` identifica a alguien
afuera del sistema y no tiene por qué quedar. `sesion.revocar` suma el grupo de la misma forma.
`registrarEvento` de `auth` recibe el grupo como un dato más.

## Risks / Trade-offs

- [La auditoría crece mucho más] → se agrupan las consultas repetidas, y el directorio queda
  afuera. Los índices por grupo, actor y acción ya existen.
- [Ver la auditoría deja un evento que otros ven] → es lo pedido: quién revisa también queda
  registrado, y sólo lo ven los demás.
- [Una consulta repetida dentro de los diez minutos no deja evento propio] → la primera ya dice
  quién, qué y cuándo; la ventana es corta.
- [Una falla de la base deja sin datos] → es la regla elegida para los datos personales.

## Migration Plan

Sin tablas nuevas: los eventos usan la tabla que existe. Volver atrás es revertir el código; los
eventos ya escritos quedan.
