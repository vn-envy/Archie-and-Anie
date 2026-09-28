CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`github_id` text,
	`email` text,
	`name` text DEFAULT '' NOT NULL,
	`bonus` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_wallet_unique` ON `accounts` (`wallet_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_github_unique` ON `accounts` (`github_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_email_unique` ON `accounts` (`email`);--> statement-breakpoint
CREATE INDEX `accounts_bonus` ON `accounts` (`bonus`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`hash` text PRIMARY KEY NOT NULL,
	`wallet_id` text NOT NULL,
	`expires` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sessions_wallet` ON `sessions` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `sessions_expires` ON `sessions` (`expires`);--> statement-breakpoint
CREATE TABLE `auth_tokens` (
	`hash` text PRIMARY KEY NOT NULL,
	`purpose` text NOT NULL,
	`subject` text NOT NULL,
	`expires` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `auth_tokens_expires` ON `auth_tokens` (`expires`);--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`customer_id` text DEFAULT '' NOT NULL,
	`product_id` text NOT NULL,
	`tier` text NOT NULL,
	`interval` text NOT NULL,
	`status` text NOT NULL,
	`anchor` integer NOT NULL,
	`paid_until` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `subscriptions_account` ON `subscriptions` (`account_id`,`status`);--> statement-breakpoint
CREATE TABLE `grants_next` (
	`payment_id` text PRIMARY KEY NOT NULL,
	`order_id` text,
	`wallet_id` text NOT NULL,
	`credits` integer NOT NULL,
	`expires` integer NOT NULL,
	`source` text DEFAULT 'pack' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`wallet_id`) REFERENCES `wallets`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `grants_next`(`payment_id`,`order_id`,`wallet_id`,`credits`,`expires`,`source`,`created_at`) SELECT `payment_id`,`order_id`,`wallet_id`,`credits`,`expires`,'pack',`created_at` FROM `grants`;--> statement-breakpoint
DROP TABLE `grants`;--> statement-breakpoint
ALTER TABLE `grants_next` RENAME TO `grants`;--> statement-breakpoint
CREATE UNIQUE INDEX `grants_order_id_unique` ON `grants` (`order_id`);--> statement-breakpoint
CREATE INDEX `grants_wallet` ON `grants` (`wallet_id`);--> statement-breakpoint
CREATE INDEX `grants_live` ON `grants` (`wallet_id`,`expires`);
