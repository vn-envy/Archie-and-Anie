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
UPDATE `grants` SET `expires`=`created_at`+7776000000 WHERE `source`='bonus' AND `expires`>`created_at`+7776000000;--> statement-breakpoint
-- Founding credits are now 10 (lib/commerce/offer.ts launch). Those granted before were 2: each becomes 10 in all. A grant
-- counts the drawings made from it against itself, so what an account already spent stays spent and 10 minus that is left.
-- The launch pool counts grants, not credits, so it does not move.
UPDATE `grants` SET `credits`=10 WHERE `source`='bonus' AND `credits`<10;--> statement-breakpoint
-- Plan credits now carry over one month: month k of a subscription lasts to addMonths(anchor,k+2) (lib/commerce/ledger.ts
-- topUp, rollover 1 on Latte and Affogato). Months issued before ended with their own cycle, addMonths(anchor,k+1). A live
-- one gets the new end, so an earlier subscriber carries over like a new one, and the next month issued trims what carried
-- to creditCap (80 Latte, 300 Affogato) as it does for everyone. addMonths keeps the day of the month (the last day of a
-- shorter month) and the time of day. Only a grant still on the old end changes, so running this again changes nothing.
WITH `m` AS (
 SELECT g.`payment_id` AS `id`,g.`expires`,s.`anchor`/1000 AS `a`,s.`anchor`%86400000 AS `t`,CAST(strftime('%d',s.`anchor`/1000,'unixepoch') AS INTEGER) AS `d`,
  CAST(substr(g.`payment_id`,length(s.`id`)+6,instr(substr(g.`payment_id`,length(s.`id`)+6),':')-1) AS INTEGER) AS `k`
 FROM `grants` g JOIN `subscriptions` s ON substr(g.`payment_id`,1,length(s.`id`)+5)='sub:'||s.`id`||':'
 WHERE g.`source`='subscription' AND g.`expires`>strftime('%s','now')*1000
),`c` AS (
 SELECT `id`,`expires`,
  strftime('%s',`a`,'unixepoch','start of month','+'||(`k`+1)||' months')*1000+(MIN(`d`,CAST(strftime('%d',`a`,'unixepoch','start of month','+'||(`k`+2)||' months','-1 day') AS INTEGER))-1)*86400000+`t` AS `ends`,
  strftime('%s',`a`,'unixepoch','start of month','+'||(`k`+2)||' months')*1000+(MIN(`d`,CAST(strftime('%d',`a`,'unixepoch','start of month','+'||(`k`+3)||' months','-1 day') AS INTEGER))-1)*86400000+`t` AS `carried`
 FROM `m`
)
UPDATE `grants` SET `expires`=(SELECT `carried` FROM `c` WHERE `c`.`id`=`grants`.`payment_id`) WHERE `payment_id` IN (SELECT `id` FROM `c` WHERE `expires`=`ends`);
