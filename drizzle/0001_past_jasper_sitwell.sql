CREATE TABLE `job_results` (
	`job_id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`request_id` text NOT NULL,
	`payload` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `job_results_request` ON `job_results` (`wallet_id`,`request_id`);--> statement-breakpoint
CREATE INDEX `job_results_expires` ON `job_results` (`expires`);