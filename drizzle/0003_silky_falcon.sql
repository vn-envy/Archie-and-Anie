CREATE TABLE `diagram_shares` (
	`id` text PRIMARY KEY NOT NULL,
	`project` text NOT NULL,
	`owner_hash` text NOT NULL,
	`created_at` integer NOT NULL
);
