# Design

## Context

`personas` guarda tramos de pertenencia; un cambio de unidad puede cerrar un tramo y abrir otro sin que la persona deje su grupo. `funcionesVigentes` reconstruye el actor por pedido. Afiliación consulta `miembrosActivos` a la fecha de corte, mientras Salidas usa `miembrosDelGrupo` con la fecha de inicio y consulta titulares de cargos por fecha para firmar.

## Goals / Non-Goals

**Goals:** Compartir una sola regla de vigencia de la licencia sin confundir pertenecer al grupo con estar habilitado para participar o ejercer una función.

**Non-Goals:** Motivos ni adjuntos de licencia, programación futura o levantamiento automático, nuevos roles, periodos reconstruidos antes del backup o una carga incremental sobre una base en uso.

## Decisions

- **Períodos independientes del tramo de unidad.** Guardar en `personas` un período por persona y grupo con `desde`, `hasta` inclusive y origen normal o importado. `hasta: null` es una licencia abierta y un índice parcial impide repetirla. No usar el ID del tramo: cambiar de unidad o categoría no termina la licencia. La baja y el cierre usan el fin de pertenencia de `ciclo-de-la-pertenencia`; cuando el pase entre grupos esté disponible, el origen aplica el mismo cierre en su transacción de salida.
- **Un criterio de calendario.** Usar `Core.reloj` en operaciones normales: registrar empieza hoy y levantar cierra ayer. El caso del mismo día deja un intervalo sin días vigentes, igual que la anulación de una pertenencia del mismo día. La validación de alcance y la auditoría corren en los caminos del servidor; las mutations se agregan al inventario. El padrón y la ficha muestran el estado sin publicar el motivo ni dar más acceso al comisionado.
- **Filtrar por finalidad.** `funcionesVigentes` quita sólo los roles de ámbito grupo cuyo ID corresponde a la licencia: dirigente, cargos y Secretaría. No se toca Auth ni se reconstruyen los nombramientos. Afiliación y Salidas consultan la elegibilidad por fecha a través de `personas`; ficha, padrón e historial siguen consultando la pertenencia. Ningún módulo lee la tabla de licencias ajena.
- **Separar titular de firmante.** La consulta histórica de quién ocupa un cargo no cambia. Salidas obtiene los titulares habilitados en la fecha del registro y usa esa respuesta al imprimir líneas, mostrar firmas pendientes y registrar firmas en app o papel. Un archivo adjunto no habilita un cargo suspendido. La emisión revisa la elegibilidad de la nómina antes de congelarla; las actas de incorporación comparten la selección de candidatos a la fecha de inicio.
- **El importador registra una observación.** Usa el corte para la pertenencia y para el inicio efectivo de la licencia en GPS, marcando que se observó en el backup. Conserva los mismos controles de duplicados, grupo, documento y unidad que para `Alta`. Los registros de licencias y pertenencias se guardan juntos y se cuentan en la auditoría de la importación.

## Risks / Trade-offs

- [Todo el plantel del grupo queda suspendido] → Mantener el acceso de recuperación del administrador elevado; no dar permisos especiales a una jefatura en licencia.
- [Confundir un corte de afiliación con la fecha de la sesión o de una firma] → Probar fechas a ambos lados de la licencia y distinguir fecha de corte, inicio de salida y fecha en que se registra la firma.
- [La pausa se arrastra tras un traslado] → Cerrar el intervalo al salir del grupo y no al cambiar de tramo dentro de él.

## Migration Plan

Agregar la tabla vacía con la migración oficial después de `ciclo-de-la-pertenencia`. Los datos existentes siguen como estaban; no hay licencias implícitas. Generar una base nueva si se vuelve a importar Brújula. Una versión anterior no aplicaría la suspensión de permisos: no volver a ella en una base con licencias vigentes sin un plan explícito de acceso y restauración.
