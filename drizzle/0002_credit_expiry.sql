ALTER TABLE `orders` ADD `expiry_days` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE `orders` SET `expiry_days` = -1;--> statement-breakpoint
ALTER TABLE `grants` ADD `expires` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `grant_id` text;--> statement-breakpoint
UPDATE `grants` SET `expires` = 253402300799000 WHERE `expires` = 0;--> statement-breakpoint
WITH ranked_jobs AS (
 SELECT id,wallet_id,ROW_NUMBER() OVER (PARTITION BY wallet_id ORDER BY created_at,id) AS spent
 FROM jobs WHERE status IN ('reserved','complete')
), grant_ranges AS (
 SELECT payment_id,wallet_id,credits,SUM(credits) OVER (PARTITION BY wallet_id ORDER BY created_at,payment_id) AS ceiling
 FROM grants
)
UPDATE jobs SET grant_id=(SELECT g.payment_id FROM ranked_jobs j JOIN grant_ranges g
 ON g.wallet_id=j.wallet_id AND j.spent>g.ceiling-g.credits AND j.spent<=g.ceiling
 WHERE j.id=jobs.id) WHERE status IN ('reserved','complete');--> statement-breakpoint
CREATE INDEX `grants_live` ON `grants` (`wallet_id`,`expires`);--> statement-breakpoint
CREATE INDEX `jobs_grant` ON `jobs` (`grant_id`,`status`);
