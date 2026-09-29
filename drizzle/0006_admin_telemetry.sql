-- Coarse, Cloudflare-derived context for the admin dashboard. No IP address is ever stored:
-- country, region, city, timezone, data centre, network (ASN) and a device class read from the
-- user agent, captured when an account is first seen and refreshed at most hourly.
ALTER TABLE `accounts` ADD `country` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `region` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `city` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `timezone` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `colo` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `as_org` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `device` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `browser` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `os` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `last_seen_at` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `last_country` text;--> statement-breakpoint
-- Generation outcomes: cost, time and the input kind. Still content-free.
ALTER TABLE `jobs` ADD `cost_micros` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `latency_ms` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `input` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `error` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `finished_at` integer;--> statement-breakpoint
-- Daily aggregates keyed by a closed metric name and a short key (a country code, a device class).
CREATE TABLE `metrics_daily` (
	`day` integer NOT NULL,
	`metric` text NOT NULL,
	`key` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `metric`, `key`)
);
