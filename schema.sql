CREATE TABLE `rooms` (
	`id` integer PRIMARY KEY NOT NULL,
	`data` text NOT NULL
);
CREATE TABLE `people` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	`voice` text NOT NULL,
	`mic` integer NOT NULL,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `signals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`src` text NOT NULL,
	`dest` text NOT NULL,
	`payload` text NOT NULL,
	`sent` integer NOT NULL
);
