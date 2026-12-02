CREATE TABLE `admin_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`role` text DEFAULT 'staff' NOT NULL,
	`password_hash` text,
	`active` integer DEFAULT true NOT NULL,
	`last_login_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`deleted_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE INDEX `admin_users_role_idx` ON `admin_users` (`role`);--> statement-breakpoint
CREATE INDEX `admin_users_active_idx` ON `admin_users` (`active`);--> statement-breakpoint
CREATE TABLE `amenities` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_id` text NOT NULL,
	`name_en` text NOT NULL,
	`icon` text,
	`category` text DEFAULT 'general' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `amenities_slug_unique` ON `amenities` (`slug`);--> statement-breakpoint
CREATE INDEX `amenities_category_idx` ON `amenities` (`category`);--> statement-breakpoint
CREATE TABLE `areas` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_id` text NOT NULL,
	`name_en` text NOT NULL,
	`region` text NOT NULL,
	`latitude` real,
	`longitude` real,
	`description_id` text,
	`description_en` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `areas_slug_unique` ON `areas` (`slug`);--> statement-breakpoint
CREATE INDEX `areas_region_idx` ON `areas` (`region`);--> statement-breakpoint
CREATE TABLE `availability_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`villa_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`reason` text DEFAULT 'booking' NOT NULL,
	`booking_id` text,
	`note` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `availability_blocks_villa_range_idx` ON `availability_blocks` (`villa_id`,`start_date`,`end_date`);--> statement-breakpoint
CREATE INDEX `availability_blocks_reason_idx` ON `availability_blocks` (`reason`);--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`villa_id` text NOT NULL,
	`guest_id` text NOT NULL,
	`check_in` text NOT NULL,
	`check_out` text NOT NULL,
	`nights` integer NOT NULL,
	`adults` integer DEFAULT 1 NOT NULL,
	`children` integer DEFAULT 0 NOT NULL,
	`infants` integer DEFAULT 0 NOT NULL,
	`price_per_night_idr` integer NOT NULL,
	`subtotal_idr` integer NOT NULL,
	`cleaning_fee_idr` integer DEFAULT 0 NOT NULL,
	`service_fee_idr` integer DEFAULT 0 NOT NULL,
	`total_idr` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`payment_status` text DEFAULT 'pending' NOT NULL,
	`notes` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`confirmed_at` integer,
	`cancelled_at` integer,
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`guest_id`) REFERENCES `guests`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bookings_reference_unique` ON `bookings` (`reference`);--> statement-breakpoint
CREATE INDEX `bookings_villa_dates_idx` ON `bookings` (`villa_id`,`check_in`,`check_out`);--> statement-breakpoint
CREATE INDEX `bookings_status_idx` ON `bookings` (`status`);--> statement-breakpoint
CREATE INDEX `bookings_payment_status_idx` ON `bookings` (`payment_status`);--> statement-breakpoint
CREATE INDEX `bookings_guest_idx` ON `bookings` (`guest_id`);--> statement-breakpoint
CREATE INDEX `bookings_created_at_idx` ON `bookings` (`created_at`);--> statement-breakpoint
CREATE TABLE `guests` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`name` text NOT NULL,
	`locale` text DEFAULT 'id' NOT NULL,
	`country` text,
	`notes` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`deleted_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guests_email_unique` ON `guests` (`email`);--> statement-breakpoint
CREATE INDEX `guests_name_idx` ON `guests` (`name`);--> statement-breakpoint
CREATE TABLE `payments` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_transaction_id` text,
	`amount_idr` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`method` text,
	`paid_at` integer,
	`metadata` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `payments_booking_idx` ON `payments` (`booking_id`);--> statement-breakpoint
CREATE INDEX `payments_status_idx` ON `payments` (`status`);--> statement-breakpoint
CREATE INDEX `payments_provider_idx` ON `payments` (`provider`,`provider_transaction_id`);--> statement-breakpoint
CREATE TABLE `seasonal_rates` (
	`id` text PRIMARY KEY NOT NULL,
	`villa_id` text NOT NULL,
	`name` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`price_idr` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`min_nights` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `seasonal_rates_villa_range_idx` ON `seasonal_rates` (`villa_id`,`start_date`,`end_date`);--> statement-breakpoint
CREATE TABLE `villa_amenities` (
	`villa_id` text NOT NULL,
	`amenity_id` text NOT NULL,
	`note_id` text,
	`note_en` text,
	PRIMARY KEY(`villa_id`, `amenity_id`),
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`amenity_id`) REFERENCES `amenities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `villa_amenities_amenity_idx` ON `villa_amenities` (`amenity_id`);--> statement-breakpoint
CREATE TABLE `villa_images` (
	`id` text PRIMARY KEY NOT NULL,
	`villa_id` text NOT NULL,
	`r2_key` text,
	`url` text NOT NULL,
	`alt_id` text,
	`alt_en` text,
	`source` text DEFAULT 'unsplash' NOT NULL,
	`unsplash_id` text,
	`unsplash_url` text,
	`photographer_name` text,
	`photographer_url` text,
	`width` integer,
	`height` integer,
	`position` integer DEFAULT 0 NOT NULL,
	`is_cover` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `villa_images_villa_idx` ON `villa_images` (`villa_id`,`position`);--> statement-breakpoint
CREATE INDEX `villa_images_cover_idx` ON `villa_images` (`villa_id`,`is_cover`);--> statement-breakpoint
CREATE TABLE `villa_translations` (
	`id` text PRIMARY KEY NOT NULL,
	`villa_id` text NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	`summary` text,
	`description` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`villa_id`) REFERENCES `villas`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `villa_translations_villa_locale_idx` ON `villa_translations` (`villa_id`,`locale`);--> statement-breakpoint
CREATE INDEX `villa_translations_locale_idx` ON `villa_translations` (`locale`);--> statement-breakpoint
CREATE TABLE `villas` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`area_id` text NOT NULL,
	`latitude` real,
	`longitude` real,
	`address` text,
	`bedrooms` integer DEFAULT 1 NOT NULL,
	`bathrooms` integer DEFAULT 1 NOT NULL,
	`max_guests` integer DEFAULT 2 NOT NULL,
	`size_sqm` integer,
	`base_price_idr` integer NOT NULL,
	`currency` text DEFAULT 'IDR' NOT NULL,
	`cleaning_fee_idr` integer DEFAULT 0 NOT NULL,
	`service_fee_idr` integer DEFAULT 0 NOT NULL,
	`min_nights` integer DEFAULT 1 NOT NULL,
	`max_nights` integer DEFAULT 30 NOT NULL,
	`published` integer DEFAULT false NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`area_id`) REFERENCES `areas`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `villas_slug_unique` ON `villas` (`slug`);--> statement-breakpoint
CREATE INDEX `villas_area_idx` ON `villas` (`area_id`);--> statement-breakpoint
CREATE INDEX `villas_published_featured_idx` ON `villas` (`published`,`featured`);--> statement-breakpoint
CREATE INDEX `villas_price_idx` ON `villas` (`base_price_idr`);--> statement-breakpoint
CREATE INDEX `villas_bedrooms_idx` ON `villas` (`bedrooms`);--> statement-breakpoint
CREATE INDEX `villas_max_guests_idx` ON `villas` (`max_guests`);--> statement-breakpoint
CREATE INDEX `villas_deleted_at_idx` ON `villas` (`deleted_at`);