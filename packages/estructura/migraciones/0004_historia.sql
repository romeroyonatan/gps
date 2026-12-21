CREATE TABLE `distritos_de_grupo` (
	`grupo_id` text NOT NULL,
	`distrito_id` text NOT NULL,
	`desde` text NOT NULL,
	`hasta` text,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`distrito_id`) REFERENCES `distritos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `distrito_de_grupo_desde` ON `distritos_de_grupo` (`grupo_id`,`desde`);--> statement-breakpoint
CREATE TABLE `periodos_de_distrito` (
	`distrito_id` text NOT NULL,
	`desde` text NOT NULL,
	`hasta` text,
	FOREIGN KEY (`distrito_id`) REFERENCES `distritos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `periodo_distrito_desde` ON `periodos_de_distrito` (`distrito_id`,`desde`);--> statement-breakpoint
CREATE TABLE `periodos_de_grupo` (
	`grupo_id` text NOT NULL,
	`desde` text NOT NULL,
	`hasta` text,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `periodo_grupo_desde` ON `periodos_de_grupo` (`grupo_id`,`desde`);--> statement-breakpoint
CREATE TABLE `periodos_de_unidad` (
	`unidad_id` text NOT NULL,
	`desde` text NOT NULL,
	`hasta` text,
	FOREIGN KEY (`unidad_id`) REFERENCES `unidades`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `periodo_unidad_desde` ON `periodos_de_unidad` (`unidad_id`,`desde`);--> statement-breakpoint
INSERT INTO `periodos_de_distrito` (`distrito_id`, `desde`, `hasta`)
SELECT `id`, strftime('%Y-%m-%d', `creado_en` / 1000, 'unixepoch', 'localtime'),
       CASE WHEN `cerrado_en` IS NULL THEN NULL
            ELSE strftime('%Y-%m-%d', `cerrado_en` / 1000, 'unixepoch', 'localtime') END
FROM `distritos`;--> statement-breakpoint
INSERT INTO `periodos_de_grupo` (`grupo_id`, `desde`, `hasta`)
SELECT `id`, strftime('%Y-%m-%d', `creado_en` / 1000, 'unixepoch', 'localtime'),
       CASE WHEN `cerrado_en` IS NULL THEN NULL
            ELSE strftime('%Y-%m-%d', `cerrado_en` / 1000, 'unixepoch', 'localtime') END
FROM `grupos`;--> statement-breakpoint
INSERT INTO `periodos_de_unidad` (`unidad_id`, `desde`, `hasta`)
SELECT `id`, strftime('%Y-%m-%d', `creado_en` / 1000, 'unixepoch', 'localtime'),
       CASE WHEN `cerrada_en` IS NULL THEN NULL
            ELSE strftime('%Y-%m-%d', `cerrada_en` / 1000, 'unixepoch', 'localtime') END
FROM `unidades`;--> statement-breakpoint
INSERT INTO `distritos_de_grupo` (`grupo_id`, `distrito_id`, `desde`, `hasta`)
SELECT `id`, `distrito_id`, strftime('%Y-%m-%d', `creado_en` / 1000, 'unixepoch', 'localtime'),
       CASE WHEN `cerrado_en` IS NULL THEN NULL
            ELSE strftime('%Y-%m-%d', `cerrado_en` / 1000, 'unixepoch', 'localtime') END
FROM `grupos`;