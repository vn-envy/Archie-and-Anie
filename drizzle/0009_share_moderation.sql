-- Public shares: the title (for the admin list), who published when signed in, whether the copy carries the
-- "Made with" credit (the publisher's plan at publication) and the bytes it stores. New shares keep their project
-- in R2 (shares/<id>/source.json) and leave `project` empty, so D1 holds metadata only.
ALTER TABLE `diagram_shares` ADD `title` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `diagram_shares` ADD `account_id` text;--> statement-breakpoint
ALTER TABLE `diagram_shares` ADD `badge` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `diagram_shares` ADD `bytes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- json_valid first: one row that is not JSON would otherwise fail this migration, and with it the deploy. It gets no title.
UPDATE `diagram_shares` SET `title`=COALESCE(CASE WHEN json_valid(`project`) THEN json_extract(`project`,'$.architecture.title') END,''),`bytes`=LENGTH(`project`);--> statement-breakpoint
CREATE INDEX `diagram_shares_created` ON `diagram_shares` (`created_at`);--> statement-breakpoint
-- Running totals, so the storage cap is one row read instead of a scan on every publication.
CREATE TABLE `share_totals` (
	`id` integer PRIMARY KEY NOT NULL,
	`shares` integer NOT NULL,
	`bytes` integer NOT NULL
);--> statement-breakpoint
INSERT OR IGNORE INTO `share_totals` (`id`,`shares`,`bytes`) SELECT 1,COUNT(*),COALESCE(SUM(`bytes`),0) FROM `diagram_shares`;--> statement-breakpoint
-- Abuse reports from the Report link on /s and /e. A closed reason, optional words from the reporter, and no
-- identifier of who reported. Kept after a takedown as the record of why a share was removed.
CREATE TABLE `share_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`share_id` text NOT NULL,
	`reason` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` integer NOT NULL,
	`resolved_at` integer
);--> statement-breakpoint
CREATE INDEX `share_reports_status` ON `share_reports` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `share_reports_share` ON `share_reports` (`share_id`);
