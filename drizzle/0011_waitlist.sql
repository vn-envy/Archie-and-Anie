CREATE TABLE `waitlist` (
	`email` text NOT NULL,
	`tier` text NOT NULL,
	`interval` text NOT NULL,
	`intent` text NOT NULL,
	`source` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`email`, `tier`, `interval`, `intent`, `source`)
);--> statement-breakpoint
CREATE INDEX `waitlist_updated` ON `waitlist` (`updated_at`);
