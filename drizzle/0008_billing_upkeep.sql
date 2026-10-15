-- Checkouts we opened, so a payment whose webhook never arrives can be traced back to its account
-- (session, then payment, then subscription). Only identifiers and the plan chosen; swept after 30 days.
CREATE TABLE `checkouts` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`tier` text NOT NULL,
	`interval` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`subscription_id` text,
	`checked_at` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `checkouts_account` ON `checkouts` (`account_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `checkouts_created` ON `checkouts` (`created_at`);--> statement-breakpoint
-- A fully refunded or charged-back period stops counting as paid; when recovery last re-read a due renewal.
ALTER TABLE `subscriptions` ADD `refunded_until` integer;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `checked_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- A dispute holds one wallet, so the hold can be lifted when the dispute ends.
ALTER TABLE `payment_holds` ADD `wallet_id` text;--> statement-breakpoint
CREATE INDEX `payment_holds_wallet` ON `payment_holds` (`wallet_id`);--> statement-breakpoint
-- Every page view counts the launch pool and sweeps stale reservations: both now read only the rows they need.
CREATE INDEX `grants_source` ON `grants` (`source`);--> statement-breakpoint
CREATE INDEX `jobs_reserved` ON `jobs` (`created_at`) WHERE `status`='reserved';
