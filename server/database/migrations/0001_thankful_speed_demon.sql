ALTER TABLE `bookings` ADD `extra_guest_fee_idr` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bookings` ADD `tax_idr` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bookings` ADD `expires_at` integer;--> statement-breakpoint
ALTER TABLE `bookings` ADD `view_token` text;--> statement-breakpoint
ALTER TABLE `bookings` ADD `view_token_expires_at` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_view_token_unique` ON `bookings` (`view_token`);--> statement-breakpoint
CREATE INDEX `bookings_expires_at_idx` ON `bookings` (`expires_at`);--> statement-breakpoint
CREATE INDEX `bookings_view_token_idx` ON `bookings` (`view_token`);--> statement-breakpoint
ALTER TABLE `villas` ADD `extra_guest_fee_idr` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `villas` ADD `base_guests_included` integer DEFAULT 2 NOT NULL;--> statement-breakpoint
ALTER TABLE `villas` ADD `tax_rate_bps` integer DEFAULT 1000 NOT NULL;