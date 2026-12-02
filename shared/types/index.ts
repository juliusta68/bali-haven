/**
 * Shared types used by both the Nuxt app and the Cloudflare Worker server.
 * Imported via the `#shared` alias provided by Nuxt 4.
 */

/** ISO 4217-style currency code — Bali Haven only accepts IDR. */
export type Currency = 'IDR'

/** Supported locales (must match shared/i18n/*.json). */
export type Locale = 'id' | 'en'

/** Cloudflare Workers timezone for Bali. */
export const BALI_TIMEZONE = 'Asia/Makassar' as const

/**
 * Cloudflare env bindings — surfaced by Nitro at `event.context.cloudflare.env`
 * and at `useRuntimeConfig()` (the public subset).
 *
 * Secrets come from `.dev.vars` locally and `wrangler secret put` in prod.
 */
export interface CloudflareBindings {
  // Bindings
  DB: D1Database
  R2: R2Bucket
  KV: KVNamespace

  // Cron triggers
  CRON_DAILY_BOOKING_REMINDER: string
  CRON_WEEKLY_DIGEST: string

  // Non-secret vars
  PUBLIC_SITE_URL: string
  DEFAULT_CURRENCY: Currency
  DEFAULT_TIMEZONE: string
  ENVIRONMENT: 'development' | 'staging' | 'production'

  // Secrets (defined in .dev.vars / `wrangler secret put`)
  NUXT_SESSION_PASSWORD: string
  OAUTH_GOOGLE_CLIENT_ID?: string
  OAUTH_GOOGLE_CLIENT_SECRET?: string
  MIDTRANS_SERVER_KEY?: string
  MIDTRANS_CLIENT_KEY?: string
  RESEND_API_KEY?: string
}

/** Money is always integer IDR (no decimals, no cents). */
export interface Money {
  amount: number
  currency: Currency
}

/** Generic API response envelope used by server routes. */
export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; details?: unknown } }
