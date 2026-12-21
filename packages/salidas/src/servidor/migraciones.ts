import type { Migracion } from '@gps/core'
import inicial from '../../migraciones/0000_inicial.sql' with { type: 'text' }
import direccion from '../../migraciones/0001_direccion.sql' with { type: 'text' }
import responsable from '../../migraciones/0002_responsable.sql' with { type: 'text' }
import telefonoYHuella from '../../migraciones/0003_telefono-y-huella.sql' with { type: 'text' }
import expediente from '../../migraciones/0004_expediente.sql' with { type: 'text' }
import unaReemision from '../../migraciones/0005_una-reemision.sql' with { type: 'text' }
import eventosCompartidos from '../../migraciones/0006_eventos-compartidos.sql' with {
  type: 'text',
}

import retiroDeAviso from '../../migraciones/0007_retiro-de-aviso.sql' with { type: 'text' }
import actas from '../../migraciones/0008_actas.sql' with { type: 'text' }
import revision from '../../migraciones/0009_revision-del-evento.sql' with { type: 'text' }
import distritoDelPermiso from '../../migraciones/0010_distrito-del-permiso.sql' with {
  type: 'text',
}

/** Las migraciones del modulo, en orden. Agregar una es generarla con
 *  `bunx drizzle-kit generate --name <x>` y sumarle una linea a esta lista. */
export const migraciones: readonly Migracion[] = [
  { nombre: '0000_inicial', sql: inicial },
  { nombre: '0001_direccion', sql: direccion },
  { nombre: '0002_responsable', sql: responsable },
  { nombre: '0003_telefono-y-huella', sql: telefonoYHuella },
  { nombre: '0004_expediente', sql: expediente },
  { nombre: '0005_una-reemision', sql: unaReemision },
  { nombre: '0006_eventos-compartidos', sql: eventosCompartidos },
  { nombre: '0007_retiro-de-aviso', sql: retiroDeAviso },
  { nombre: '0008_actas', sql: actas },
  { nombre: '0009_revision-del-evento', sql: revision },
  { nombre: '0010_distrito-del-permiso', sql: distritoDelPermiso },
]
