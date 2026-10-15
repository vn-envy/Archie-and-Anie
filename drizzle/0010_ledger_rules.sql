-- Which provider led each generation and what each stage spent, in micros: the lead's own attempts, the Claude Sonnet
-- rescue, and GPT-6 Luna's share when Claude led. `model` is the model whose answer was drawn (the lead's, when none was).
ALTER TABLE `jobs` ADD `provider` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `model` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `primary_micros` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `rescue_micros` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `fallback_micros` integer;--> statement-breakpoint
-- Fair use counts an account's drawings since midnight UTC, and the rescue cap its rescue spend this month: each reads
-- only that account's recent rows.
CREATE INDEX `jobs_wallet_created` ON `jobs` (`wallet_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `jobs_rescue` ON `jobs` (`wallet_id`,`created_at`) WHERE `rescue_micros`>0;--> statement-breakpoint
-- Founding credits lapse 90 days after they were granted. Those granted before now had no end date: they get the same 90 days.
UPDATE `grants` SET `expires`=`created_at`+7776000000 WHERE `source`='bonus' AND `expires`>`created_at`+7776000000;
