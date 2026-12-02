/**
 * Shared utilities used by both client and server.
 * Pure functions only — no `import.meta.env`, no Nuxt auto-imports here.
 *
 * Note: do NOT re-export anything from `#shared/types` here — Nuxt 4 auto-imports
 * everything in `shared/` and would warn about "duplicated imports". Import
 * `BALI_TIMEZONE`, `Locale`, etc. directly from `#shared/types` where needed.
 */
import type { Locale } from '#shared/types'

/** Format an integer IDR amount with full thousand separators. */
export function formatIDR(amount: number, locale: Locale = 'id'): string {
  const intlLocale = locale === 'en' ? 'en-US' : 'id-ID'
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/** Convert a Date or timestamp to Bali time (Asia/Makassar, UTC+8). */
export function toBaliTime(date: Date | number): Date {
  const ts = typeof date === 'number' ? date : date.getTime()
  // Bali is UTC+8, no DST. Shift the epoch so toISOString prints the Bali wall clock.
  return new Date(ts + (8 * 60 + new Date().getTimezoneOffset()) * 60_000)
}

/** YYYY-MM-DD in Bali time — used as the booking date key in D1. */
export function baliDateKey(date: Date | number): string {
  return toBaliTime(date).toISOString().slice(0, 10)
}

/** Validate a locale string from URL/cookie; default to 'id'. */
export function normalizeLocale(input: string | undefined | null): Locale {
  return input === 'en' ? 'en' : 'id'
}
