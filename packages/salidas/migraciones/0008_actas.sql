CREATE TABLE `actas_de_salida` (
	`id` text PRIMARY KEY NOT NULL,
	`recurso_id` text NOT NULL,
	`ambito` text NOT NULL,
	`revision` integer NOT NULL,
	`persona_id` text NOT NULL,
	`archivo_id` text NOT NULL,
	`cambio` text NOT NULL,
	`creado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `actas_de_salida_ambito_recurso_id_revision_unique` ON `actas_de_salida` (`ambito`,`recurso_id`,`revision`);