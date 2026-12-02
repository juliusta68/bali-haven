/**
 * POST /api/webhooks/midtrans
 *
 * Midtrans sends payment notifications to this endpoint.
 *
 * Flow:
 *   1. Verify signature: SHA512(order_id + status_code + server_key) == signature_key
 *   2. Idempotency: check KV for processed notification (TTL 24h)
 *   3. Fetch booking by reference (= Midtrans order_id)
 *   4. Verify transaction status via Midtrans Status API (defense in depth)
 *   5. Update booking status (pending → confirmed)
 *   6. Update payment status (pending → paid)
 *   7. Send confirmation email via Resend
 *   8. Mark notification as processed in KV
 *
 * Idempotency:
 *   KV key: midtrans:processed:{order_id}:{transaction_status}
 *   If key exists, webhook already processed — return 200 without side effects.
 *
 * Signature verification:
 *   Midtrans signature_key = SHA512(order_id + status_code + server_key)
 *   We recompute and compare in constant time.
 */
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, payments, villas, villaTranslations, areas, guests } from '#server/database/schema'
import { usePaymentProvider, mapMidtransStatus } from '#server/payments'
import { sendEmail, buildBookingConfirmationEmail } from '#server/services/email'

const WebhookSchema = z.object({
  order_id: z.string(),
  status_code: z.string(),
  transaction_status: z.string(),
  signature_key: z.string(),
  payment_type: z.string().optional(),
  fraud_status: z.string().optional(),
  gross_amount: z.string().optional(),
  transaction_time: z.string().optional(),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = WebhookSchema.safeParse(body)

  if (!parsed.success) {
    console.warn('[midtrans-webhook] Invalid payload:', parsed.error.message)
    setResponseStatus(event, 400)
    return { ok: false, error: 'invalid_payload' }
  }

  const { order_id, status_code, transaction_status, signature_key, payment_type, fraud_status, transaction_time } = parsed.data

  const cf = event.context.cloudflare
  const env = cf?.env as Record<string, any> | undefined
  const kv = env?.KV as KVNamespace | undefined

  // ---- Signature verification ----
  let provider
  try {
    provider = usePaymentProvider(env!)
  } catch (e) {
    console.error('[midtrans-webhook] Provider not configured:', (e as Error).message)
    setResponseStatus(event, 500)
    return { ok: false, error: 'provider_not_configured' }
  }

  const valid = await provider.verifySignature({ orderId: order_id, statusCode: status_code, signatureKey: signature_key })
  if (!valid) {
    console.warn('[midtrans-webhook] Signature verification failed for order:', order_id)
    setResponseStatus(event, 401)
    return { ok: false, error: 'invalid_signature' }
  }

  // ---- Idempotency check (KV) ----
  const idemKey = `midtrans:processed:${order_id}:${transaction_status}`
  if (kv) {
    const already = await kv.get(idemKey)
    if (already) {
      console.log('[midtrans-webhook] Already processed:', idemKey)
      return { ok: true, idempotent: true }
    }
  }

  // ---- Fetch booking by reference (= Midtrans order_id) ----
  const db = useDb(event)
  const booking = await db.select().from(bookings).where(eq(bookings.reference, order_id)).get()

  if (!booking) {
    console.warn('[midtrans-webhook] Booking not found for order:', order_id)
    setResponseStatus(event, 404)
    return { ok: false, error: 'booking_not_found' }
  }

  // ---- Defense in depth: fetch status from Midtrans API ----
  let authoritativeStatus = transaction_status
  let authoritativeFraud = fraud_status
  try {
    const statusResult = await provider.getTransactionStatus(order_id)
    authoritativeStatus = statusResult.transactionStatus
    authoritativeFraud = statusResult.fraudStatus
  } catch (e) {
    console.warn('[midtrans-webhook] Status API failed, using webhook payload:', (e as Error).message)
  }

  // ---- Map Midtrans status → Bali Haven paymentStatus ----
  const mappedStatus = mapMidtransStatus(authoritativeStatus)

  // ---- Only act on terminal statuses ----
  if (mappedStatus === 'paid') {
    // Fraud check: if fraud_status is "deny", treat as failed
    if (authoritativeFraud === 'deny') {
      console.warn('[midtrans-webhook] Fraud denied for order:', order_id)
      await db.update(payments)
        .set({ status: 'failed', metadata: JSON.stringify({ ...body, status_source: 'webhook_fraud_deny' }), paidAt: null })
        .where(eq(payments.bookingId, booking.id))
      return { ok: true, fraud: 'deny' }
    }

    // Update booking: pending → confirmed
    const now = new Date()
    if (booking.status === 'pending') {
      await db.update(bookings).set({
        status: 'confirmed',
        paymentStatus: 'paid',
        confirmedAt: now,
        updatedAt: now,
      }).where(eq(bookings.id, booking.id))

      // Update payment record
      await db.update(payments)
        .set({
          status: 'paid',
          method: payment_type || null,
          paidAt: transaction_time ? new Date(transaction_time) : now,
          providerTransactionId: order_id,
          metadata: JSON.stringify({ ...body, status_source: 'webhook' }),
        })
        .where(eq(payments.bookingId, booking.id))

      // ---- Send confirmation email ----
      const [villa, guest] = await Promise.all([
        db.select().from(villas).where(eq(villas.id, booking.villaId)).get(),
        db.select().from(guests).where(eq(guests.id, booking.guestId)).get(),
      ])

      if (villa && guest && booking.viewToken) {
        const [area, translations] = await Promise.all([
          db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
          db.select().from(villaTranslations).where(eq(villaTranslations.villaId, villa.id)).all(),
        ])
        const tr = translations.find((t) => t.locale === guest.locale) || translations[0]
        const siteUrl = env?.PUBLIC_SITE_URL || 'http://localhost:3000'

        const emailMsg = buildBookingConfirmationEmail({
          reference: booking.reference,
          villaName: tr?.name || villa.slug,
          areaName: area ? (guest.locale === 'en' ? area.nameEn : area.nameId) : '',
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          nights: booking.nights,
          guests: { adults: booking.adults, children: booking.children, infants: booking.infants },
          guestName: guest.name,
          totalIdr: booking.totalIdr,
          viewToken: booking.viewToken,
          siteUrl,
          locale: guest.locale as 'id' | 'en',
        })
        emailMsg.to = guest.email

        const result = await sendEmail(env?.RESEND_API_KEY, env?.BOOKING_FROM_EMAIL || 'Bali Haven <bookings@bali-haven.id>', emailMsg)
        console.log('[midtrans-webhook] Email sent:', result.sent ? result.id : result.error)
      }

      console.log('[midtrans-webhook] Booking confirmed:', order_id)
    }
  } else if (mappedStatus === 'failed') {
    // Mark payment as failed, release the hold
    await db.update(payments)
      .set({ status: 'failed', method: payment_type || null, metadata: JSON.stringify({ ...body, status_source: 'webhook_failed' }) })
      .where(eq(payments.bookingId, booking.id))

    // If booking was pending, mark as cancelled and release availability
    if (booking.status === 'pending') {
      await db.update(bookings).set({
        status: 'cancelled',
        paymentStatus: 'failed',
        cancelledAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(bookings.id, booking.id))

      // Delete the availability_block (releases the hold)
      const { availabilityBlocks } = await import('#server/database/schema')
      const { eq: eqFn } = await import('drizzle-orm')
      await db.delete(availabilityBlocks).where(eqFn(availabilityBlocks.bookingId, booking.id))
    }
  }

  // ---- Mark as processed in KV (24h TTL) ----
  if (kv) {
    await kv.put(idemKey, JSON.stringify({ processedAt: new Date().toISOString(), status: transaction_status }), {
      expirationTtl: 24 * 60 * 60,
    })
  }

  return { ok: true }
})
