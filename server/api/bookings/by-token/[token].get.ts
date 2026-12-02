/**
 * GET /api/bookings/by-token/[token]
 * Magic link access — guest enters token from email to view their booking.
 * Token is stored in bookings.view_token, expires after 7 days.
 */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, villas, villaTranslations, areas, guests } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token')
  if (!token) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_token', message: 'Missing token' } }
  }

  const { locale } = getQuery(event)
  const loc = locale === 'en' ? 'en' : 'id'

  const db = useDb(event)

  const booking = await db.select().from(bookings).where(eq(bookings.viewToken, token)).get()
  if (!booking) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Booking not found' } }
  }

  // Check token expiry
  if (booking.viewTokenExpiresAt && booking.viewTokenExpiresAt < new Date()) {
    setResponseStatus(event, 410)
    return { ok: false as const, error: { code: 'token_expired', message: 'Magic link has expired' } }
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

  const [area, translations] = await Promise.all([
    db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
    db.select().from(villaTranslations).where(eq(villaTranslations.villaId, villa.id)).all(),
  ])
  const tr = translations.find((t) => t.locale === loc) || translations[0]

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
        areaName: area ? (loc === 'en' ? area.nameEn : area.nameId) : '',
        address: villa.address,
      },
      guest: {
        name: guest.name,
        email: guest.email,
      },
      notes: booking.notes,
    },
  }
})
