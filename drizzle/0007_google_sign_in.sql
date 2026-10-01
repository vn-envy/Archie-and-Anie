-- Google sign-in: the account's stable Google subject id, unique like github_id.
ALTER TABLE `accounts` ADD `google_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_google_unique` ON `accounts` (`google_id`);
