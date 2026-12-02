/**
 * Bali Haven — Drizzle schema for Cloudflare D1 (SQLite).
 *
 * Conventions
 * -----------
 * - IDs: ULID for `villas` and `bookings` (sortable, time-ordered); nanoid for
 *   everything else (translations, images, junction rows, guests, payments).
 * - Timestamps: integer Unix epoch (ms) in UTC. Drizzle `mode: 'timestamp'`
 *   stores/returns JS Date; underlying column is INTEGER.
 * - Money: integer IDR (no decimals, no cents). Each money column is paired
 *   with a `*_currency` text column defaulting to 'IDR'.
 * - Soft delete: `deleted_at INTEGER NULL` on `villas`, `guests`, `admin_users`.
 * - Indexes: tuned for (a) listing filters and (b) availability checks.
 *
 * Generate a migration:  pnpm db:generate
 * Apply locally:         pnpm db:migrate:local
 * Apply to remote D1:    pnpm db:migrate:remote
 */

import { sql } from 'drizzle-orm'
import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
  primaryKey,
} from 'drizzle-orm/sqlite-core'

// =========================================================================
// 1. AREAS — lookup (Canggu, Seminyak, Ubud, Uluwatu, Nusa Dua, Sanur)
// =========================================================================
export const areas = sqliteTable('areas', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameId: text('name_id').notNull(),
  nameEn: text('name_en').notNull(),
  region: text('region').notNull(), // 'badung', 'gianyar', etc.
  latitude: real('latitude'),
  longitude: real('longitude'),
  descriptionId: text('description_id'),
  descriptionEn: text('description_en'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  index('areas_region_idx').on(t.region),
])

// =========================================================================
// 2. AMENITIES — lookup (pool, wifi, chef, etc.)
// =========================================================================
export const amenities = sqliteTable('amenities', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameId: text('name_id').notNull(),
  nameEn: text('name_en').notNull(),
  icon: text('icon'), // iconify name e.g. 'ph:swimming-pool-bold'
  category: text('category').notNull().default('general'), // general, kitchen, outdoor, service
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  index('amenities_category_idx').on(t.category),
])

// =========================================================================
// 3. VILLAS — main entity (ULID id, soft-delete)
// =========================================================================
export const villas = sqliteTable('villas', {
  id: text('id').primaryKey(), // ULID — sortable
  slug: text('slug').notNull().unique(),
  areaId: text('area_id').notNull().references(() => areas.id, { onDelete: 'restrict' }),

  // Geo
  latitude: real('latitude'),
  longitude: real('longitude'),
  address: text('address'),

  // Capacity
  bedrooms: integer('bedrooms').notNull().default(1),
  bathrooms: integer('bathrooms').notNull().default(1),
  maxGuests: integer('max_guests').notNull().default(2),
  sizeSqm: integer('size_sqm'),

  // Pricing — integer IDR
  basePriceIdr: integer('base_price_idr').notNull(),
  currency: text('currency').notNull().default('IDR'),
  cleaningFeeIdr: integer('cleaning_fee_idr').notNull().default(0),
  serviceFeeIdr: integer('service_fee_idr').notNull().default(0),
  minNights: integer('min_nights').notNull().default(1),
  maxNights: integer('max_nights').notNull().default(30),
  // Extra-guest fee — charged per extra guest per night beyond baseGuestsIncluded
  extraGuestFeeIdr: integer('extra_guest_fee_idr').notNull().default(0),
  baseGuestsIncluded: integer('base_guests_included').notNull().default(2),
  // Tax rate as basis points (1000 = 10% PPN)
  taxRateBps: integer('tax_rate_bps').notNull().default(1000),

  // State
  published: integer('published', { mode: 'boolean' }).notNull().default(false),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),

  // Timestamps (UTC ms)
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (t) => [
  index('villas_area_idx').on(t.areaId),
  index('villas_published_featured_idx').on(t.published, t.featured),
  index('villas_price_idx').on(t.basePriceIdr),
  index('villas_bedrooms_idx').on(t.bedrooms),
  index('villas_max_guests_idx').on(t.maxGuests),
  index('villas_deleted_at_idx').on(t.deletedAt),
])

// =========================================================================
// 4. VILLA_TRANSLATIONS — i18n for name/summary/description (ID + EN)
// =========================================================================
export const villaTranslations = sqliteTable('villa_translations', {
  id: text('id').primaryKey(), // nanoid
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'cascade' }),
  locale: text('locale').notNull(), // 'id' | 'en'
  name: text('name').notNull(),
  summary: text('summary'),
  description: text('description'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  uniqueIndex('villa_translations_villa_locale_idx').on(t.villaId, t.locale),
  index('villa_translations_locale_idx').on(t.locale),
])

// =========================================================================
// 5. VILLA_IMAGES — R2 references + Unsplash attribution
// =========================================================================
export const villaImages = sqliteTable('villa_images', {
  id: text('id').primaryKey(), // nanoid
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'cascade' }),
  // Either R2 object key or external URL (Unsplash placeholder for now)
  r2Key: text('r2_key'),
  url: text('url').notNull(), // CDN URL or external URL
  altId: text('alt_id'),
  altEn: text('alt_en'),

  // Source attribution (Unsplash policy: credit required)
  source: text('source').notNull().default('unsplash'), // 'unsplash' | 'r2' | 'upload'
  unsplashId: text('unsplash_id'),
  unsplashUrl: text('unsplash_url'), // photo page URL
  photographerName: text('photographer_name'),
  photographerUrl: text('photographer_url'), // unsplash.com/@username

  // Display
  width: integer('width'),
  height: integer('height'),
  position: integer('position').notNull().default(0),
  isCover: integer('is_cover', { mode: 'boolean' }).notNull().default(false),

  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  index('villa_images_villa_idx').on(t.villaId, t.position),
  index('villa_images_cover_idx').on(t.villaId, t.isCover),
])

// =========================================================================
// 6. VILLA_AMENITIES — junction villas ↔ amenities
// =========================================================================
export const villaAmenities = sqliteTable('villa_amenities', {
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'cascade' }),
  amenityId: text('amenity_id').notNull().references(() => amenities.id, { onDelete: 'cascade' }),
  // Optional override (e.g. "heated pool" vs "pool")
  noteId: text('note_id'),
  noteEn: text('note_en'),
}, (t) => [
  primaryKey({ columns: [t.villaId, t.amenityId] }),
  index('villa_amenities_amenity_idx').on(t.amenityId),
])

// =========================================================================
// 7. SEASONAL_RATES — price overrides for date ranges
// =========================================================================
export const seasonalRates = sqliteTable('seasonal_rates', {
  id: text('id').primaryKey(),
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), // 'High Season', 'Peak Season', 'Nyepi'
  // Date range stored as YYYY-MM-DD text (Bali timezone, see shared/utils)
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  priceIdr: integer('price_idr').notNull(),
  currency: text('currency').notNull().default('IDR'),
  minNights: integer('min_nights'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  // Critical index: range scan for "what rate applies on date X"
  index('seasonal_rates_villa_range_idx').on(t.villaId, t.startDate, t.endDate),
])

// =========================================================================
// 8. AVAILABILITY_BLOCKS — dates blocked for bookings / maintenance / owner
// =========================================================================
export const availabilityBlocks = sqliteTable('availability_blocks', {
  id: text('id').primaryKey(),
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'cascade' }),
  startDate: text('start_date').notNull(), // YYYY-MM-DD (Bali tz)
  endDate: text('end_date').notNull(),
  reason: text('reason').notNull().default('booking'), // booking|maintenance|owner|holiday
  bookingId: text('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
  note: text('note'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  // Critical index: the availability lookup query
  index('availability_blocks_villa_range_idx').on(t.villaId, t.startDate, t.endDate),
  index('availability_blocks_reason_idx').on(t.reason),
])

// =========================================================================
// 9. GUESTS — booking customer info (idempotent by email)
// =========================================================================
export const guests = sqliteTable('guests', {
  id: text('id').primaryKey(), // nanoid
  email: text('email').notNull().unique(),
  phone: text('phone'),
  name: text('name').notNull(),
  locale: text('locale').notNull().default('id'),
  country: text('country'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (t) => [
  index('guests_name_idx').on(t.name),
])

// =========================================================================
// 10. BOOKINGS — reservation records (ULID id, human reference)
// =========================================================================
export const bookings = sqliteTable('bookings', {
  id: text('id').primaryKey(), // ULID — sortable, time-ordered
  reference: text('reference').notNull().unique(), // BH-2026-00001
  villaId: text('villa_id').notNull().references(() => villas.id, { onDelete: 'restrict' }),
  guestId: text('guest_id').notNull().references(() => guests.id, { onDelete: 'restrict' }),

  // Stay dates (Bali tz, YYYY-MM-DD)
  checkIn: text('check_in').notNull(),
  checkOut: text('check_out').notNull(),
  nights: integer('nights').notNull(),

  // Guest composition
  adults: integer('adults').notNull().default(1),
  children: integer('children').notNull().default(0),
  infants: integer('infants').notNull().default(0),

  // Pricing snapshot at booking time (integer IDR)
  pricePerNightIdr: integer('price_per_night_idr').notNull(),
  subtotalIdr: integer('subtotal_idr').notNull(),
  extraGuestFeeIdr: integer('extra_guest_fee_idr').notNull().default(0),
  cleaningFeeIdr: integer('cleaning_fee_idr').notNull().default(0),
  serviceFeeIdr: integer('service_fee_idr').notNull().default(0),
  taxIdr: integer('tax_idr').notNull().default(0),
  totalIdr: integer('total_idr').notNull(),
  currency: text('currency').notNull().default('IDR'),

  // State machine
  status: text('status').notNull().default('pending'),
  // pending → confirmed → completed
  // pending → cancelled | expired
  paymentStatus: text('payment_status').notNull().default('pending'),
  // pending | paid | partial | refunded | failed

  notes: text('notes'),

  // Pending hold — booking auto-expires (Cron releases availability) if not paid
  expiresAt: integer('expires_at', { mode: 'timestamp' }),

  // Magic link — guest can view booking via this token (no login required)
  viewToken: text('view_token').unique(),
  viewTokenExpiresAt: integer('view_token_expires_at', { mode: 'timestamp' }),

  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  confirmedAt: integer('confirmed_at', { mode: 'timestamp' }),
  cancelledAt: integer('cancelled_at', { mode: 'timestamp' }),
}, (t) => [
  // Availability overlap query: WHERE villa_id = ? AND check_in < ? AND check_out > ?
  index('bookings_villa_dates_idx').on(t.villaId, t.checkIn, t.checkOut),
  index('bookings_status_idx').on(t.status),
  index('bookings_payment_status_idx').on(t.paymentStatus),
  index('bookings_guest_idx').on(t.guestId),
  index('bookings_created_at_idx').on(t.createdAt),
  index('bookings_expires_at_idx').on(t.expiresAt),
  index('bookings_view_token_idx').on(t.viewToken),
])

// =========================================================================
// 11. PAYMENTS — provider transactions (one booking → many payment attempts)
// =========================================================================
export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(), // nanoid
  bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(), // midtrans | xendit | manual
  providerTransactionId: text('provider_transaction_id'),
  amountIdr: integer('amount_idr').notNull(),
  currency: text('currency').notNull().default('IDR'),
  status: text('status').notNull().default('pending'), // pending | paid | failed | refunded
  method: text('method'), // credit_card | bank_transfer | qris | va
  paidAt: integer('paid_at', { mode: 'timestamp' }),
  metadata: text('metadata'), // JSON string (provider response)
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [
  index('payments_booking_idx').on(t.bookingId),
  index('payments_status_idx').on(t.status),
  index('payments_provider_idx').on(t.provider, t.providerTransactionId),
])

// =========================================================================
// 12. ADMIN_USERS — staff dashboard access (WebAuthn later)
// =========================================================================
export const adminUsers = sqliteTable('admin_users', {
  id: text('id').primaryKey(), // nanoid
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('staff'), // admin | manager | staff
  // WebAuthn credentials will be stored separately in later phase
  // For now, password hash for dev seed only
  passwordHash: text('password_hash'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch() * 1000)`),
  deletedAt: integer('deleted_at', { mode: 'timestamp' }),
}, (t) => [
  index('admin_users_role_idx').on(t.role),
  index('admin_users_active_idx').on(t.active),
])

// =========================================================================
// Inferred types (imported elsewhere as `import type { Villa } from '#shared/types/db'`)
// =========================================================================
export type Area = typeof areas.$inferSelect
export type NewArea = typeof areas.$inferInsert
export type Amenity = typeof amenities.$inferSelect
export type NewAmenity = typeof amenities.$inferInsert
export type Villa = typeof villas.$inferSelect
export type NewVilla = typeof villas.$inferInsert
export type VillaTranslation = typeof villaTranslations.$inferSelect
export type NewVillaTranslation = typeof villaTranslations.$inferInsert
export type VillaImage = typeof villaImages.$inferSelect
export type NewVillaImage = typeof villaImages.$inferInsert
export type VillaAmenity = typeof villaAmenities.$inferSelect
export type NewVillaAmenity = typeof villaAmenities.$inferInsert
export type SeasonalRate = typeof seasonalRates.$inferSelect
export type NewSeasonalRate = typeof seasonalRates.$inferInsert
export type AvailabilityBlock = typeof availabilityBlocks.$inferSelect
export type NewAvailabilityBlock = typeof availabilityBlocks.$inferInsert
export type Guest = typeof guests.$inferSelect
export type NewGuest = typeof guests.$inferInsert
export type Booking = typeof bookings.$inferSelect
export type NewBooking = typeof bookings.$inferInsert
export type Payment = typeof payments.$inferSelect
export type NewPayment = typeof payments.$inferInsert
export type AdminUser = typeof adminUsers.$inferSelect
export type NewAdminUser = typeof adminUsers.$inferInsert
