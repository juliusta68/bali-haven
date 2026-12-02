/**
 * POST /api/bookings/[reference]/pay
 *
 * Initiates a Midtrans Snap transaction for the booking.
 *   1. Fetch booking (must be pending, not expired)
 *   2. Create payment record (status=pending)
 *   3. Call Midtrans Snap API → get snap_token + redirect_url
 *   4. Return token + URL for frontend to redirect / invoke snap.pay()
 *
 * Frontend flow:
 *   - User clicks "Pay" on /booking/[villaSlug]/review
 *   - This endpoint is called
 *   - Frontend either:
 *       a) redirect to redirect_url (non-JS flow), or
 *       b) load Snap.js and call snap.pay(snapToken) (modal flow)
 */
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { eq, and } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, payments, villas, villaTranslations, areas, guests } from '#server/database/schema'
import { usePaymentProvider } from '#server/payments'
import { formatIDR } from '#shared/utils'

export default defineEventHandler(async (event) => {
  const reference = getRouterParam(event, 'reference')
  if (!reference) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_reference', message: 'Missing reference' } }
  }

  const cf = event.context.cloudflare
  const env = cf?.env as Record<string, any> | undefined

  const db = useDb(event)

  // ---- Fetch booking ----
  const booking = await db.select().from(bookings).where(eq(bookings.reference, reference)).get()
  if (!booking) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Booking not found' } }
  }

  if (booking.status !== 'pending') {
    setResponseStatus(event, 409)
    return {
      ok: false as const,
      error: { code: 'invalid_status', message: `Booking is ${booking.status}, cannot initiate payment` },
    }
  }

  // Check expiry
  const now = new Date()
  if (booking.expiresAt && booking.expiresAt < now) {
    setResponseStatus(event, 410)
    return { ok: false as const, error: { code: 'expired', message: 'Booking hold has expired. Please start a new booking.' } }
  }

  // ---- Fetch joined data for Midtrans payload ----
  const [villa, guest] = await Promise.all([
    db.select().from(villas).where(eq(villas.id, booking.villaId)).get(),
    db.select().from(guests).where(eq(guests.id, booking.guestId)).get(),
  ])
  if (!villa || !guest) {
    setResponseStatus(event, 500)
    return { ok: false as const, error: { code: 'data_missing', message: 'Booking data incomplete' } }
  }

  // ---- Build Midtrans item_details ----
  const nights = booking.nights
  const itemDetails = [
    {
      id: 'villa-stay',
      name: `${villa.slug} × ${nights} nights`,
      price: booking.subtotalIdr,
      quantity: 1,
      brand: 'Bali Haven',
      category: 'Villa rental',
    },
  ]
  if (booking.extraGuestFeeIdr > 0) {
    itemDetails.push({
      id: 'extra-guest',
      name: 'Extra guest fee',
      price: booking.extraGuestFeeIdr,
      quantity: 1,
      category: 'Fee',
    })
  }
  if (booking.cleaningFeeIdr > 0) {
    itemDetails.push({
      id: 'cleaning',
      name: 'Cleaning fee',
      price: booking.cleaningFeeIdr,
      quantity: 1,
      category: 'Fee',
    })
  }
  if (booking.serviceFeeIdr > 0) {
    itemDetails.push({
      id: 'service',
      name: 'Service charge',
      price: booking.serviceFeeIdr,
      quantity: 1,
      category: 'Fee',
    })
  }
  if (booking.taxIdr > 0) {
    itemDetails.push({
      id: 'tax',
      name: 'PPN 10%',
      price: booking.taxIdr,
      quantity: 1,
      category: 'Tax',
    })
  }

  // ---- Customer details ----
  const nameParts = guest.name.split(' ')
  const customerDetails = {
    first_name: nameParts[0] || guest.name,
    last_name: nameParts.slice(1).join(' ') || undefined,
    email: guest.email,
    phone: guest.phone || undefined,
  }

  // ---- Finish URL — redirect here after Midtrans payment ----
  const siteUrl = env?.PUBLIC_SITE_URL || 'http://localhost:3000'
  const finishUrl = `${siteUrl}/booking/confirm/${reference}`

  // ---- Create Midtrans transaction ----
  let provider
  try {
    provider = usePaymentProvider(env!)
  } catch (e) {
    // Midtrans not configured — return mock for dev
    console.warn('[pay] Midtrans not configured, returning mock:', (e as Error).message)
    return {
      ok: true as const,
      data: {
        snapToken: 'MOCK_SNAP_TOKEN_' + nanoid(8),
        redirectUrl: `${siteUrl}/booking/confirm/${reference}?mock=1`,
        orderId: reference,
        provider: 'mock',
        mockMode: true,
      },
    }
  }

  const tx = await provider.createTransaction({
    orderId: reference,
    grossAmountIdr: booking.totalIdr,
    itemDetails,
    customerDetails,
    finishUrl,
  })

  // ---- Insert payment record (pending) ----
  const paymentId = nanoid(10)
  await db.insert(payments).values({
    id: paymentId,
    bookingId: booking.id,
    provider: provider.name,
    providerTransactionId: null,
    amountIdr: booking.totalIdr,
    currency: booking.currency,
    status: 'pending',
    method: null,
    paidAt: null,
    metadata: JSON.stringify({ snapToken: tx.snapToken, redirectUrl: tx.redirectUrl }),
    createdAt: new Date(),
  })

  return {
    ok: true as const,
    data: {
      snapToken: tx.snapToken,
      redirectUrl: tx.redirectUrl,
      orderId: tx.orderId,
      provider: provider.name,
      totalIdr: booking.totalIdr,
    },
  }
})
