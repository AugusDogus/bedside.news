CREATE TABLE `pins` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`subtitle` text NOT NULL,
	`url` text NOT NULL,
	`post_id` integer,
	`updated_at` integer NOT NULL
);
