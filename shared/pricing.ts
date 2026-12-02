/**
 * Bali Haven — Pricing calculation module (pure functions).
 *
 * This module is the single source of truth for booking price calculation.
 * Both the client (live preview) and server (authoritative) use it.
 *
 * Formula:
 *   subtotalIdr       = Σ per-night price (seasonal rate or base price)
 *   extraGuestFeeIdr  = max(0, guests - baseGuestsIncluded) × extraGuestFeeIdr × nights
 *   cleaningFeeIdr    = villa.cleaningFeeIdr (fixed)
 *   serviceFeeIdr     = villa.serviceFeeIdr (fixed)
 *   taxableAmount     = subtotalIdr + extraGuestFeeIdr + serviceFeeIdr
 *   taxIdr            = round(taxableAmount × taxRateBps / 10000)   // 1000 bps = 10%
 *   totalIdr          = subtotalIdr + extraGuestFeeIdr + cleaningFeeIdr + serviceFeeIdr + taxIdr
 *
 * All amounts are integer IDR (no decimals). Tax is rounded to nearest rupiah.
 */

// =========================================================================
// Types
// =========================================================================

export interface PricingVillaInput {
  id: string
  basePriceIdr: number
  cleaningFeeIdr: number
  serviceFeeIdr: number
  extraGuestFeeIdr: number
  baseGuestsIncluded: number
  taxRateBps: number // 1000 = 10%
  minNights: number
  maxNights: number
  currency: string
}

export interface PricingSeasonalRate {
  name: string
  startDate: string // YYYY-MM-DD
  endDate: string   // exclusive — guest checks out on this date
  priceIdr: number
  minNights: number | null
}

export interface PricingGuests {
  adults: number
  children: number
  infants: number // infants don't count toward extra-guest fee
}

export interface PricingResult {
  villaId: string
  checkIn: string
  checkOut: string
  nights: number
  perNight: Array<{ date: string; priceIdr: number; rateName: string }>
  subtotalIdr: number
  extraGuests: number
  extraGuestFeeIdr: number
  cleaningFeeIdr: number
  serviceFeeIdr: number
  taxIdr: number
  totalIdr: number
  currency: string
  minNightsMet: boolean
  maxNightsMet: boolean
  validationErrors: string[]
}

// =========================================================================
// Constants
// =========================================================================

/** 15 minutes — pending booking hold before auto-release via Cron */
export const PENDING_HOLD_MS = 15 * 60 * 1000

/** 7 days — magic link view token expiry */
export const VIEW_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000

// =========================================================================
// Pure pricing function
// =========================================================================

export function calculateBookingPrice(
  villa: PricingVillaInput,
  seasonalRates: PricingSeasonalRate[],
  checkIn: string,
  checkOut: string,
  guests: PricingGuests,
): PricingResult {
  const errors: string[] = []
  const nights = nightsBetween(checkIn, checkOut)

  if (nights <= 0) {
    errors.push('check_out_must_be_after_check_in')
  }
  if (nights > 0 && nights < villa.minNights) {
    errors.push(`min_nights_not_met:${villa.minNights}`)
  }
  if (nights > villa.maxNights) {
    errors.push(`max_nights_exceeded:${villa.maxNights}`)
  }
  const totalGuests = guests.adults + guests.children
  if (totalGuests < 1) {
    errors.push('at_least_one_guest_required')
  }
  if (guests.adults < 1) {
    errors.push('at_least_one_adult_required')
  }

  // Per-night prices
  const perNight: PricingResult['perNight'] = []
  for (let i = 0; i < nights; i++) {
    const date = addDays(checkIn, i)
    const rate = seasonalRates.find((r) => date >= r.startDate && date < r.endDate)
    const priceIdr = rate ? rate.priceIdr : villa.basePriceIdr
    const rateName = rate ? rate.name : 'Base rate'
    perNight.push({ date, priceIdr, rateName })
  }

  const subtotalIdr = perNight.reduce((sum, n) => sum + n.priceIdr, 0)

  // Extra guest fee — only adults + children count (infants free)
  const extraGuests = Math.max(0, totalGuests - villa.baseGuestsIncluded)
  const extraGuestFeeIdr = extraGuests * villa.extraGuestFeeIdr * nights

  const cleaningFeeIdr = villa.cleaningFeeIdr
  const serviceFeeIdr = villa.serviceFeeIdr

  // Tax (PPN) — applied to subtotal + extra guest fee + service charge
  // Cleaning fee is typically not taxed in Indonesia
  const taxableAmount = subtotalIdr + extraGuestFeeIdr + serviceFeeIdr
  const taxIdr = Math.round((taxableAmount * villa.taxRateBps) / 10000)

  const totalIdr = subtotalIdr + extraGuestFeeIdr + cleaningFeeIdr + serviceFeeIdr + taxIdr

  // Min nights — also check seasonal rate min nights
  const applicableRateMinNights = seasonalRates
    .filter((r) => r.minNights !== null)
    .filter((r) => overlapsRange(r.startDate, r.endDate, checkIn, checkOut))
    .map((r) => r.minNights as number)
  const requiredMinNights = Math.max(villa.minNights, ...applicableRateMinNights)

  return {
    villaId: villa.id,
    checkIn,
    checkOut,
    nights,
    perNight,
    subtotalIdr,
    extraGuests,
    extraGuestFeeIdr,
    cleaningFeeIdr,
    serviceFeeIdr,
    taxIdr,
    totalIdr,
    currency: villa.currency,
    minNightsMet: nights >= requiredMinNights,
    maxNightsMet: nights <= villa.maxNights,
    validationErrors: errors,
  }
}

// =========================================================================
// Helpers — date math on YYYY-MM-DD strings (UTC, no DST)
// =========================================================================

export function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`)
  const b = Date.parse(`${checkOut}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0
  return Math.round((b - a) / (24 * 60 * 60 * 1000))
}

export function addDays(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`)
  if (Number.isNaN(t)) return date
  return new Date(t + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function overlapsRange(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return startA < endB && endA > startB
}

// =========================================================================
// Booking reference generator — human-friendly, unique-ish
// =========================================================================

export function generateBookingReference(): string {
  const year = new Date().getFullYear().toString().slice(-2)
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `BH-${year}-${rand}`
}
