CREATE TABLE `eventos_de_salida` (
	`id` text PRIMARY KEY NOT NULL,
	`distrito_id` text,
	`nombre` text NOT NULL,
	`lugar` text NOT NULL,
	`direccion` text NOT NULL,
	`localidad` text NOT NULL,
	`provincia` text NOT NULL,
	`desde` text NOT NULL,
	`hasta` text NOT NULL,
	`telefono` text NOT NULL,
	`responsable_general` text NOT NULL,
	`recorrido` text,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `participaciones_de_evento` (
	`id` text PRIMARY KEY NOT NULL,
	`evento_id` text NOT NULL,
	`grupo_id` text NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`evento_id`) REFERENCES `eventos_de_salida`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participaciones_de_evento_evento_id_grupo_id_unique` ON `participaciones_de_evento` (`evento_id`,`grupo_id`);--> statement-breakpoint
ALTER TABLE `permisos` ADD `participacion_id` text REFERENCES participaciones_de_evento(id);--> statement-breakpoint
ALTER TABLE `permisos` ADD `responsable_general` text;--> statement-breakpoint
ALTER TABLE `permisos` ADD `recorrido` text;