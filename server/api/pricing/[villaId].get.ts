/**
 * GET /api/pricing/:villaId?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0&infants=0
 * Returns full pricing breakdown using the shared pricing module:
 * per-night (seasonal), extra guest fee, cleaning, service, tax 10%, total.
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { getVillaPricing } from '#server/database/queries'
import { villas, seasonalRates } from '#server/database/schema'
import { calculateBookingPrice, type PricingVillaInput, type PricingSeasonalRate } from '#shared/pricing'

const QuerySchema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  adults: z.coerce.number().int().min(1).max(20).default(1),
  children: z.coerce.number().int().min(0).max(20).default(0),
  infants: z.coerce.number().int().min(0).max(10).default(0),
})

export default defineEventHandler(async (event) => {
  const villaId = getRouterParam(event, 'villaId')
  if (!villaId) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_villa_id', message: 'Missing villaId' } }
  }

  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: parsed.error.message } }
  }

  const { checkIn, checkOut, adults, children, infants } = parsed.data
  if (checkOut <= checkIn) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_range', message: 'checkOut must be after checkIn' } }
  }

  const db = useDb(event)

  // Fetch villa + seasonal rates, then delegate to the pure pricing module.
  const villa = await db.select().from(villas).where(eq(villas.id, villaId)).get()
  if (!villa) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Villa not found' } }
  }

  const rateRows = await db
    .select()
    .from(seasonalRates)
    .where(eq(seasonalRates.villaId, villaId))
    .all()

  const villaInput: PricingVillaInput = {
    id: villa.id,
    basePriceIdr: villa.basePriceIdr,
    cleaningFeeIdr: villa.cleaningFeeIdr,
    serviceFeeIdr: villa.serviceFeeIdr,
    extraGuestFeeIdr: villa.extraGuestFeeIdr,
    baseGuestsIncluded: villa.baseGuestsIncluded,
    taxRateBps: villa.taxRateBps,
    minNights: villa.minNights,
    maxNights: villa.maxNights,
    currency: villa.currency,
  }

  const ratesInput: PricingSeasonalRate[] = rateRows.map((r) => ({
    name: r.name,
    startDate: r.startDate,
    endDate: r.endDate,
    priceIdr: r.priceIdr,
    minNights: r.minNights,
  }))

  const pricing = calculateBookingPrice(villaInput, ratesInput, checkIn, checkOut, {
    adults,
    children,
    infants,
  })

  return { ok: true as const, data: pricing }
})
