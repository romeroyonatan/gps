ALTER TABLE `permisos` ADD `distrito_id` text;
--> statement-breakpoint
UPDATE `permisos`
SET `distrito_id` = (
  SELECT `distrito_id` FROM `grupos` WHERE `grupos`.`id` = `permisos`.`grupo_id`
)
WHERE `estado` IN ('emitido', 'firmado', 'anulado');