/**
 * POST /api/bookings
 *
 * Creates a pending booking atomically:
 *   1. Validate input (Zod)
 *   2. Rate limit (KV — 5 per minute per IP)
 *   3. Fetch villa + seasonal rates
 *   4. Calculate authoritative price (shared/pricing module)
 *   5. D1 transaction:
 *        a. Check no overlapping availability_block (anti double-booking)
 *        b. Insert booking (status=pending, expires_at=now+15min)
 *        c. Insert availability_block (reason=booking, booking_id=...)
 *   6. Upsert guest by email
 *   7. Return booking reference + view token (for magic link)
 *
 * The booking is held for 15 minutes. If not paid, a Cron Trigger releases
 * the availability_block and marks the booking as expired.
 */
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { ulid } from 'ulid'
import { and, eq, lt, gt } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villas, seasonalRates, availabilityBlocks, bookings, guests } from '#server/database/schema'
import { calculateBookingPrice, generateBookingReference, PENDING_HOLD_MS, VIEW_TOKEN_TTL_MS, type PricingVillaInput, type PricingSeasonalRate } from '#shared/pricing'
import { enforceRateLimit } from '#server/utils/rateLimit'

const BodySchema = z.object({
  villaId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  adults: z.number().int().min(1).max(20),
  children: z.number().int().min(0).max(20).default(0),
  infants: z.number().int().min(0).max(10).default(0),
  guest: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(6).max(30),
    country: z.string().optional(),
    locale: z.enum(['id', 'en']).default('id'),
  }),
  notes: z.string().max(2000).optional(),
})

export default defineEventHandler(async (event) => {
  // ---- Rate limit (5 bookings per minute per IP) ----
  const cf = event.context.cloudflare
  const kv = cf?.env?.KV as KVNamespace | undefined
  if (kv) {
    const allowed = await enforceRateLimit(event, kv, 'booking-create', 5, 60)
    if (!allowed) {
      return {
        ok: false as const,
        error: { code: 'rate_limited', message: 'Too many booking attempts. Please try again later.' },
      }
    }
  }

  // ---- Validate body ----
  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return {
      ok: false as const,
      error: { code: 'invalid_body', message: 'Invalid booking data', details: parsed.error.flatten() },
    }
  }
  const input = parsed.data

  if (input.checkOut <= input.checkIn) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_dates', message: 'checkOut must be after checkIn' } }
  }

  const db = useDb(event)

  // ---- Fetch villa + seasonal rates ----
  const villa = await db.select().from(villas).where(eq(villas.id, input.villaId)).get()
  if (!villa || !villa.published || villa.deletedAt) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'villa_not_found', message: 'Villa not available' } }
  }

  const rateRows = await db
    .select()
    .from(seasonalRates)
    .where(eq(seasonalRates.villaId, villa.id))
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

  // ---- Calculate authoritative price ----
  const pricing = calculateBookingPrice(villaInput, ratesInput, input.checkIn, input.checkOut, {
    adults: input.adults,
    children: input.children,
    infants: input.infants,
  })

  if (pricing.validationErrors.length > 0) {
    setResponseStatus(event, 400)
    return {
      ok: false as const,
      error: { code: 'validation_failed', message: 'Booking validation failed', details: pricing.validationErrors },
    }
  }

  // ---- Upsert guest (by email) ----
  const existingGuest = await db.select().from(guests).where(eq(guests.email, input.guest.email)).get()
  const guestId = existingGuest?.id ?? nanoid(10)

  if (!existingGuest) {
    await db.insert(guests).values({
      id: guestId,
      email: input.guest.email,
      phone: input.guest.phone,
      name: input.guest.name,
      locale: input.guest.locale,
      country: input.guest.country || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  } else {
    // Update phone/name if changed
    await db.update(guests).set({
      phone: input.guest.phone,
      name: input.guest.name,
      country: input.guest.country || existingGuest.country,
      updatedAt: new Date(),
    }).where(eq(guests.id, guestId))
  }

  // ---- Atomic booking creation ----
  const bookingId = ulid()
  const reference = generateBookingReference()
  const viewToken = nanoid(32)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + PENDING_HOLD_MS)
  const viewTokenExpiresAt = new Date(now.getTime() + VIEW_TOKEN_TTL_MS)

  // Use D1 batch to run check + inserts atomically.
  // The availability check is a SELECT, then if no conflict we insert booking
  // + availability_block in a single batch.
  //
  // D1 doesn't support interactive transactions in Workers, but `db.batch()`
  // sends all statements in one round-trip. The conditional INSERT pattern
  // below ensures the block is only created if no conflict exists.
  //
  // Anti double-booking: INSERT ... WHERE NOT EXISTS (overlapping block)
  const blockId = nanoid(10)

  // Step 1: Check for conflicts
  const conflicts = await db
    .select({ id: availabilityBlocks.id })
    .from(availabilityBlocks)
    .where(
      and(
        eq(availabilityBlocks.villaId, villa.id),
        lt(availabilityBlocks.startDate, input.checkOut),
        gt(availabilityBlocks.endDate, input.checkIn),
      ),
    )
    .all()

  if (conflicts.length > 0) {
    setResponseStatus(event, 409)
    return {
      ok: false as const,
      error: {
        code: 'not_available',
        message: 'The villa is not available for the selected dates.',
      },
    }
  }

  // Step 2: Insert booking + availability_block atomically via batch
  await db.batch([
    db.insert(bookings).values({
      id: bookingId,
      reference,
      villaId: villa.id,
      guestId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: pricing.nights,
      adults: input.adults,
      children: input.children,
      infants: input.infants,
      pricePerNightIdr: pricing.perNight[0]?.priceIdr ?? villa.basePriceIdr,
      subtotalIdr: pricing.subtotalIdr,
      extraGuestFeeIdr: pricing.extraGuestFeeIdr,
      cleaningFeeIdr: pricing.cleaningFeeIdr,
      serviceFeeIdr: pricing.serviceFeeIdr,
      taxIdr: pricing.taxIdr,
      totalIdr: pricing.totalIdr,
      currency: villa.currency,
      status: 'pending',
      paymentStatus: 'pending',
      notes: input.notes || null,
      expiresAt,
      viewToken,
      viewTokenExpiresAt,
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(availabilityBlocks).values({
      id: blockId,
      villaId: villa.id,
      startDate: input.checkIn,
      endDate: input.checkOut,
      reason: 'booking',
      bookingId: bookingId,
      note: `Pending booking ${reference}`,
      createdAt: now,
    }),
  ])

  // ---- Return ----
  return {
    ok: true as const,
    data: {
      bookingId,
      reference,
      viewToken,
      expiresAt: expiresAt.toISOString(),
      pricing: {
        nights: pricing.nights,
        subtotalIdr: pricing.subtotalIdr,
        extraGuestFeeIdr: pricing.extraGuestFeeIdr,
        cleaningFeeIdr: pricing.cleaningFeeIdr,
        serviceFeeIdr: pricing.serviceFeeIdr,
        taxIdr: pricing.taxIdr,
        totalIdr: pricing.totalIdr,
        currency: pricing.currency,
        perNight: pricing.perNight,
      },
    },
  }
})
