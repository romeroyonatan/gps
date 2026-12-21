-- Los nombres cerrados repetidos dejan de liberarse: agregamos el año de cierre
-- y un ordinal sólo si varias unidades iguales cerraron en el mismo año.
WITH candidatas AS (
  SELECT
    `id`,
    `nombre`,
    strftime('%Y', `cerrada_en` / 1000, 'unixepoch', 'localtime') AS `anio`,
    ROW_NUMBER() OVER (
      PARTITION BY `grupo_id`, `rama`, `nombre`, strftime('%Y', `cerrada_en` / 1000, 'unixepoch', 'localtime')
      ORDER BY `id`
    ) AS `orden`
  FROM `unidades`
  WHERE `cerrada_en` IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM `unidades` AS `otra`
      WHERE `otra`.`grupo_id` = `unidades`.`grupo_id`
        AND `otra`.`rama` = `unidades`.`rama`
        AND `otra`.`nombre` = `unidades`.`nombre`
        AND `otra`.`id` <> `unidades`.`id`
    )
)
UPDATE `unidades`
SET `nombre` = (
  SELECT `nombre` || ' (' || `anio` || CASE WHEN `orden` > 1 THEN '-' || `orden` ELSE '' END || ')'
  FROM `candidatas` WHERE `candidatas`.`id` = `unidades`.`id`
)
WHERE `id` IN (SELECT `id` FROM `candidatas`);--> statement-breakpoint
DROP INDEX `unidad_abierta_por_grupo_rama_nombre`;--> statement-breakpoint
CREATE UNIQUE INDEX `unidad_por_grupo_rama_nombre` ON `unidades` (`grupo_id`,`rama`,`nombre`);