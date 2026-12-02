/**
 * GET /api/admin/bookings/[id]
 * Fetch full booking detail by ID (admin only). Includes villa + guest data.
 */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, villas, villaTranslations, areas, guests } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing booking id' })

  const { locale } = getQuery(event)
  const loc = locale === 'en' ? 'en' : 'id'

  const db = useDb(event)
  const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get()
  if (!booking) return createError({ statusCode: 404, statusMessage: 'Booking not found' })

  const [villa, guest] = await Promise.all([
    db.select().from(villas).where(eq(villas.id, booking.villaId)).get(),
    db.select().from(guests).where(eq(guests.id, booking.guestId)).get(),
  ])
  if (!villa || !guest) return createError({ statusCode: 404, statusMessage: 'Data incomplete' })

  const [area, translations] = await Promise.all([
    db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
    db.select().from(villaTranslations).where(eq(villaTranslations.villaId, villa.id)).all(),
  ])
  const tr = translations.find((t) => t.locale === loc) || translations[0]

  return {
    ok: true as const,
    data: {
      id: booking.id,
      reference: booking.reference,
      status: booking.status,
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
