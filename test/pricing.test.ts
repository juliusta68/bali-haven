import { describe, expect, it } from 'vitest'
import {
  calculateBookingPrice,
  generateBookingReference,
  nightsBetween,
  addDays,
  PENDING_HOLD_MS,
  VIEW_TOKEN_TTL_MS,
  type PricingVillaInput,
  type PricingSeasonalRate,
} from '../shared/pricing'

// =========================================================================
// Fixtures
// =========================================================================

const BASE_VILLA: PricingVillaInput = {
  id: 'villa-test-01',
  basePriceIdr: 5_000_000,
  cleaningFeeIdr: 400_000,
  serviceFeeIdr: 300_000,
  extraGuestFeeIdr: 250_000,
  baseGuestsIncluded: 4,
  taxRateBps: 1000, // 10%
  minNights: 2,
  maxNights: 30,
  currency: 'IDR',
}

const NO_RATES: PricingSeasonalRate[] = []

const SEASONAL_RATES: PricingSeasonalRate[] = [
  {
    name: 'Low Season',
    startDate: '2026-01-10',
    endDate: '2026-06-30',
    priceIdr: 4_250_000, // 5M × 0.85
    minNights: null,
  },
  {
    name: 'High Season',
    startDate: '2026-07-01',
    endDate: '2026-08-31',
    priceIdr: 5_000_000,
    minNights: 3,
  },
  {
    name: 'Peak Season',
    startDate: '2026-12-20',
    endDate: '2027-01-05',
    priceIdr: 7_000_000, // 5M × 1.4
    minNights: 5,
  },
]

const DEFAULT_GUESTS = { adults: 2, children: 0, infants: 0 }

// =========================================================================
// Date helpers
// =========================================================================

describe('date helpers', () => {
  it('nightsBetween — 2 nights', () => {
    expect(nightsBetween('2026-11-01', '2026-11-03')).toBe(2)
  })

  it('nightsBetween — same day = 0', () => {
    expect(nightsBetween('2026-11-01', '2026-11-01')).toBe(0)
  })

  it('nightsBetween — checkout before checkin = 0', () => {
    expect(nightsBetween('2026-11-05', '2026-11-01')).toBe(0)
  })

  it('nightsBetween — cross month boundary', () => {
    expect(nightsBetween('2026-11-30', '2026-12-02')).toBe(2)
  })

  it('addDays — +5 days', () => {
    expect(addDays('2026-11-01', 5)).toBe('2026-11-06')
  })

  it('addDays — cross month', () => {
    expect(addDays('2026-11-30', 2)).toBe('2026-12-02')
  })

  it('addDays — +0 = same', () => {
    expect(addDays('2026-11-15', 0)).toBe('2026-11-15')
  })
})

// =========================================================================
// Basic pricing — no seasonal rates
// =========================================================================

describe('calculateBookingPrice — base pricing (no seasonal rates)', () => {
  it('2 nights, 2 guests, within base → no extra guest fee', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', DEFAULT_GUESTS)
    expect(result.nights).toBe(2)
    expect(result.subtotalIdr).toBe(10_000_000) // 5M × 2
    expect(result.extraGuests).toBe(0)
    expect(result.extraGuestFeeIdr).toBe(0)
    expect(result.cleaningFeeIdr).toBe(400_000)
    expect(result.serviceFeeIdr).toBe(300_000)
    // tax = (10M + 0 + 300K) × 10% = 1,030,000
    expect(result.taxIdr).toBe(1_030_000)
    // total = 10M + 0 + 400K + 300K + 1.03M = 11,730,000
    expect(result.totalIdr).toBe(11_730_000)
    expect(result.minNightsMet).toBe(true)
    expect(result.maxNightsMet).toBe(true)
    expect(result.validationErrors).toHaveLength(0)
  })

  it('1 night — below min nights', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-02', DEFAULT_GUESTS)
    expect(result.nights).toBe(1)
    expect(result.minNightsMet).toBe(false)
    expect(result.validationErrors).toContain('min_nights_not_met:2')
  })

  it('30 nights — exactly max', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-12-01', DEFAULT_GUESTS)
    expect(result.nights).toBe(30)
    expect(result.maxNightsMet).toBe(true)
  })

  it('31 nights — exceeds max', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-12-02', DEFAULT_GUESTS)
    expect(result.nights).toBe(31)
    expect(result.maxNightsMet).toBe(false)
    expect(result.validationErrors.some((e) => e.startsWith('max_nights_exceeded'))).toBe(true)
  })

  it('perNight breakdown — each night shows correct price + rate name', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-04', DEFAULT_GUESTS)
    expect(result.perNight).toHaveLength(3)
    expect(result.perNight[0]).toEqual({ date: '2026-11-01', priceIdr: 5_000_000, rateName: 'Base rate' })
    expect(result.perNight[1]).toEqual({ date: '2026-11-02', priceIdr: 5_000_000, rateName: 'Base rate' })
    expect(result.perNight[2]).toEqual({ date: '2026-11-03', priceIdr: 5_000_000, rateName: 'Base rate' })
  })
})

// =========================================================================
// Seasonal rates
// =========================================================================

describe('calculateBookingPrice — seasonal rates', () => {
  it('low season — 0.85× base price', () => {
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-03-01', '2026-03-04', DEFAULT_GUESTS)
    expect(result.nights).toBe(3)
    expect(result.perNight[0]!.priceIdr).toBe(4_250_000)
    expect(result.perNight[0]!.rateName).toBe('Low Season')
    expect(result.subtotalIdr).toBe(12_750_000)
  })

  it('high season — min nights = 3 enforced', () => {
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-07-10', '2026-07-13', DEFAULT_GUESTS)
    expect(result.nights).toBe(3)
    expect(result.perNight[0]!.rateName).toBe('High Season')
    expect(result.minNightsMet).toBe(true)
  })

  it('high season — 2 nights fails min nights (rate-specific)', () => {
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-07-10', '2026-07-12', DEFAULT_GUESTS)
    expect(result.nights).toBe(2)
    expect(result.minNightsMet).toBe(false)
  })

  it('peak season — 1.4× base price + min 5 nights', () => {
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-12-22', '2026-12-27', DEFAULT_GUESTS)
    expect(result.nights).toBe(5)
    expect(result.perNight[0]!.priceIdr).toBe(7_000_000)
    expect(result.perNight[0]!.rateName).toBe('Peak Season')
    expect(result.subtotalIdr).toBe(35_000_000)
    expect(result.minNightsMet).toBe(true)
  })

  it('peak season — 3 nights fails min 5', () => {
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-12-22', '2026-12-25', DEFAULT_GUESTS)
    expect(result.nights).toBe(3)
    expect(result.minNightsMet).toBe(false)
  })

  it('cross-season booking — low + gap + high season in one stay', () => {
    // June 29 (low) → July 2 (high) = 3 nights
    // Note: June 30 falls in a GAP between Low (ends 06-30 exclusive) and High (starts 07-01)
    // so it uses the base price.
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-06-29', '2026-07-02', DEFAULT_GUESTS)
    expect(result.nights).toBe(3)
    expect(result.perNight[0]!.rateName).toBe('Low Season')
    expect(result.perNight[0]!.priceIdr).toBe(4_250_000)
    expect(result.perNight[1]!.rateName).toBe('Base rate') // gap day
    expect(result.perNight[1]!.priceIdr).toBe(5_000_000)
    expect(result.perNight[2]!.rateName).toBe('High Season')
    expect(result.perNight[2]!.priceIdr).toBe(5_000_000)
    // subtotal = 4.25M + 5M + 5M = 14,250,000
    expect(result.subtotalIdr).toBe(14_250_000)
  })

  it('rate end_date is exclusive — last night of peak uses base price', () => {
    // Peak ends 2027-01-05 (exclusive). Night of Jan 4 → peak. Night of Jan 5 → base.
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2027-01-04', '2027-01-06', DEFAULT_GUESTS)
    expect(result.nights).toBe(2)
    expect(result.perNight[0]!.rateName).toBe('Peak Season')
    expect(result.perNight[1]!.rateName).toBe('Base rate')
  })
})

// =========================================================================
// Extra guest fee
// =========================================================================

describe('calculateBookingPrice — extra guest fee', () => {
  it('guests within base → no extra fee', () => {
    const guests = { adults: 4, children: 0, infants: 0 }
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', guests)
    expect(result.extraGuests).toBe(0)
    expect(result.extraGuestFeeIdr).toBe(0)
  })

  it('2 extra guests × 2 nights × 250K = 1,000,000', () => {
    const guests = { adults: 6, children: 0, infants: 0 }
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', guests)
    expect(result.extraGuests).toBe(2)
    expect(result.extraGuestFeeIdr).toBe(1_000_000)
  })

  it('children count toward extra guest fee', () => {
    const guests = { adults: 3, children: 3, infants: 0 }
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', guests)
    expect(result.extraGuests).toBe(2)
    expect(result.extraGuestFeeIdr).toBe(1_000_000)
  })

  it('infants do NOT count toward extra guest fee', () => {
    const guests = { adults: 4, children: 0, infants: 2 }
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', guests)
    expect(result.extraGuests).toBe(0)
    expect(result.extraGuestFeeIdr).toBe(0)
  })

  it('extra guest fee scales with nights', () => {
    const guests = { adults: 5, children: 0, infants: 0 }
    const r3 = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-04', guests)
    const r7 = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-08', guests)
    expect(r3.extraGuestFeeIdr).toBe(750_000)   // 1 extra × 250K × 3
    expect(r7.extraGuestFeeIdr).toBe(1_750_000) // 1 extra × 250K × 7
  })

  it('villa with 0 extraGuestFeeIdr → always 0 regardless of guests', () => {
    const villa = { ...BASE_VILLA, extraGuestFeeIdr: 0 }
    const guests = { adults: 10, children: 0, infants: 0 }
    const result = calculateBookingPrice(villa, NO_RATES, '2026-11-01', '2026-11-03', guests)
    expect(result.extraGuests).toBe(6)
    expect(result.extraGuestFeeIdr).toBe(0)
  })
})

// =========================================================================
// Tax (PPN 10%)
// =========================================================================

describe('calculateBookingPrice — tax calculation', () => {
  it('tax 10% on subtotal + extra + service (NOT cleaning)', () => {
    const guests = { adults: 6, children: 0, infants: 0 } // 2 extra
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', guests)
    // subtotal = 10M, extra = 1M, service = 300K, cleaning = 400K (not taxed)
    // taxableAmount = 10M + 1M + 300K = 11,300,000
    // tax = 1,130,000
    expect(result.taxIdr).toBe(1_130_000)
  })

  it('tax rounded to nearest rupiah', () => {
    const villa = { ...BASE_VILLA, basePriceIdr: 1_555_555, serviceFeeIdr: 0, extraGuestFeeIdr: 0, cleaningFeeIdr: 0 }
    const result = calculateBookingPrice(villa, NO_RATES, '2026-11-01', '2026-11-02', DEFAULT_GUESTS)
    // subtotal = 1,555,555 → taxable = 1,555,555 → tax = 155,555.5 → round = 155,556
    expect(result.taxIdr).toBe(155_556)
  })

  it('tax 0% when taxRateBps = 0', () => {
    const villa = { ...BASE_VILLA, taxRateBps: 0 }
    const result = calculateBookingPrice(villa, NO_RATES, '2026-11-01', '2026-11-03', DEFAULT_GUESTS)
    expect(result.taxIdr).toBe(0)
  })

  it('tax 11% when taxRateBps = 1100', () => {
    const villa = { ...BASE_VILLA, taxRateBps: 1100 }
    const result = calculateBookingPrice(villa, NO_RATES, '2026-11-01', '2026-11-03', DEFAULT_GUESTS)
    // taxable = 10M + 0 + 300K = 10,300,000 → tax = 1,133,000
    expect(result.taxIdr).toBe(1_133_000)
  })
})

// =========================================================================
// Total integrity
// =========================================================================

describe('calculateBookingPrice — total integrity', () => {
  it('total = subtotal + extra + cleaning + service + tax', () => {
    const guests = { adults: 6, children: 0, infants: 0 }
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-04', guests)
    const expectedTotal =
      result.subtotalIdr +
      result.extraGuestFeeIdr +
      result.cleaningFeeIdr +
      result.serviceFeeIdr +
      result.taxIdr
    expect(result.totalIdr).toBe(expectedTotal)
  })

  it('total with peak season + extra guests + tax', () => {
    const guests = { adults: 8, children: 0, infants: 0 } // 4 extra
    const result = calculateBookingPrice(BASE_VILLA, SEASONAL_RATES, '2026-12-22', '2026-12-27', guests)
    expect(result.nights).toBe(5)
    expect(result.subtotalIdr).toBe(35_000_000)     // 7M × 5
    expect(result.extraGuestFeeIdr).toBe(5_000_000) // 4 × 250K × 5
    expect(result.cleaningFeeIdr).toBe(400_000)
    expect(result.serviceFeeIdr).toBe(300_000)
    // taxable = 35M + 5M + 300K = 40,300,000 → tax = 4,030,000
    expect(result.taxIdr).toBe(4_030_000)
    // total = 35M + 5M + 400K + 300K + 4.03M = 44,730,000
    expect(result.totalIdr).toBe(44_730_000)
  })
})

// =========================================================================
// Validation errors
// =========================================================================

describe('calculateBookingPrice — validation errors', () => {
  it('checkout == checkin → 0 nights + error', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-01', DEFAULT_GUESTS)
    expect(result.nights).toBe(0)
    expect(result.validationErrors).toContain('check_out_must_be_after_check_in')
  })

  it('0 guests → error', () => {
    const result = calculateBookingPrice(BASE_VILLA, NO_RATES, '2026-11-01', '2026-11-03', { adults: 0, children: 0, infants: 0 })
    expect(result.validationErrors).toContain('at_least_one_guest_required')
    expect(result.validationErrors).toContain('at_least_one_adult_required')
  })

  it('multiple errors collected', () => {
    const result = calculateBookingPrice(
      BASE_VILLA,
      NO_RATES,
      '2026-11-01',
      '2026-11-01', // same day
      { adults: 0, children: 0, infants: 0 }, // no guests
    )
    expect(result.validationErrors.length).toBeGreaterThanOrEqual(2)
  })
})

// =========================================================================
// Booking reference generator
// =========================================================================

describe('generateBookingReference', () => {
  it('produces BH-YY-XXXXX format', () => {
    const ref = generateBookingReference()
    expect(ref).toMatch(/^BH-\d{2}-[A-Z0-9]{5}$/)
  })

  it('produces unique refs (probabilistic)', () => {
    const refs = new Set<string>()
    for (let i = 0; i < 1000; i++) {
      refs.add(generateBookingReference())
    }
    // With 5-char base36 random, collision rate is negligible for 1000 samples
    expect(refs.size).toBeGreaterThan(990)
  })
})

// =========================================================================
// Constants
// =========================================================================

describe('constants', () => {
  it('PENDING_HOLD_MS = 15 minutes', () => {
    expect(PENDING_HOLD_MS).toBe(15 * 60 * 1000)
  })

  it('VIEW_TOKEN_TTL_MS = 7 days', () => {
    expect(VIEW_TOKEN_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000)
  })
})
