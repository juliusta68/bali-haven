/**
 * GET /api/bookings/[reference]
 * Public lookup by booking reference (shown on confirmation page).
 * Does NOT require auth — the reference itself is the "soft secret".
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, villas, villaTranslations, areas, guests } from '#server/database/schema'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
})

export default defineEventHandler(async (event) => {
  const reference = getRouterParam(event, 'reference')
  if (!reference) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_reference', message: 'Missing reference' } }
  }

  const parsed = QuerySchema.safeParse(getQuery(event))
  const locale = parsed.success ? parsed.data.locale : 'id'

  const db = useDb(event)

  const booking = await db.select().from(bookings).where(eq(bookings.reference, reference)).get()
  if (!booking) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Booking not found' } }
  }

  // Fetch joined data
  const [villa, guest] = await Promise.all([
    db.select().from(villas).where(eq(villas.id, booking.villaId)).get(),
    db.select().from(guests).where(eq(guests.id, booking.guestId)).get(),
  ])
  if (!villa || !guest) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Booking data incomplete' } }
  }

  const [area, translation] = await Promise.all([
    db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
    db.select().from(villaTranslations)
      .where(eq(villaTranslations.villaId, villa.id))
      .all(),
  ])

  const tr = translation.find((t) => t.locale === locale) || translation[0]

  const now = new Date()
  const isExpired = booking.status === 'pending' && booking.expiresAt && booking.expiresAt < now

  return {
    ok: true as const,
    data: {
      id: booking.id,
      reference: booking.reference,
      status: isExpired ? 'expired' : booking.status,
      paymentStatus: booking.paymentStatus,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: booking.nights,
      adults: booking.adults,
      children: booking.children,
      infants: booking.infants,
      pricing: {
        pricePerNightIdr: booking.pricePerNightIdr,
        subtotalIdr: booking.subtotalIdr,
        extraGuestFeeIdr: booking.extraGuestFeeIdr,
        cleaningFeeIdr: booking.cleaningFeeIdr,
        serviceFeeIdr: booking.serviceFeeIdr,
        taxIdr: booking.taxIdr,
        totalIdr: booking.totalIdr,
        currency: booking.currency,
      },
      expiresAt: booking.expiresAt?.toISOString() || null,
      confirmedAt: booking.confirmedAt?.toISOString() || null,
      createdAt: booking.createdAt.toISOString(),
      villa: {
        id: villa.id,
        slug: villa.slug,
        name: tr?.name || villa.slug,
        areaName: area ? (locale === 'en' ? area.nameEn : area.nameId) : '',
        coverImage: null, // could fetch from villaImages if needed
      },
      guest: {
        name: guest.name,
        email: guest.email,
        phone: guest.phone,
      },
      notes: booking.notes,
    },
  }
})
