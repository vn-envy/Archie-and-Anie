CREATE TABLE `referral_counts` (
	`day` integer NOT NULL,
	`ref` text NOT NULL,
	`event` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`day`, `ref`, `event`)
);
