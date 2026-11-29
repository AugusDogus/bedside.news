PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_subscribers` (
	`phone` text NOT NULL,
	`page_id` text NOT NULL,
	`status` text NOT NULL,
	`consented_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`phone`, `page_id`),
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
DROP TABLE `subscribers`;--> statement-breakpoint
ALTER TABLE `__new_subscribers` RENAME TO `subscribers`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `subscribers_page_id_idx` ON `subscribers` (`page_id`);