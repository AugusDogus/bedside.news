CREATE TABLE `subscribers` (
	`phone` text PRIMARY KEY NOT NULL,
	`status` text NOT NULL,
	`consented_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
