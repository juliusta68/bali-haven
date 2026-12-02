/**
 * Cron handler — runs every 5 minutes.
 * Releases availability_blocks for pending bookings that have expired
 * (expires_at < now), and marks those bookings as expired.
 *
 * Triggered by Cloudflare Cron Trigger: */5 * * * *
 */
import { and, eq, lt } from 'drizzle-orm'
import { createDb } from '#server/database/client'
import { bookings, availabilityBlocks } from '#server/database/schema'

export default defineScheduledEventHandler(async (event) => {
  const env = event.context.cloudflare?.env
  console.log('[cron] release-pending-bookings fired', {
    env: env?.ENVIRONMENT,
    at: new Date().toISOString(),
  })

  if (!env?.DB) {
    console.warn('[cron] DB binding not available — skipping')
    return { ok: true, skipped: true }
  }

  const db = createDb(env.DB as D1Database)
  const now = new Date()

  // Find pending bookings whose hold has expired
  const expiredBookings = await db
    .select({ id: bookings.id, reference: bookings.reference })
    .from(bookings)
    .where(
      and(
        eq(bookings.status, 'pending'),
        lt(bookings.expiresAt, now),
      ),
    )
    .all()

  if (expiredBookings.length === 0) {
    console.log('[cron] No expired pending bookings')
    return { ok: true, released: 0 }
  }

  console.log(`[cron] Found ${expiredBookings.length} expired pending bookings`)

  // For each expired booking: delete availability_block + update booking status
  for (const b of expiredBookings) {
    await db.batch([
      // Release the availability hold
      db.delete(availabilityBlocks).where(eq(availabilityBlocks.bookingId, b.id)),
      // Mark booking as expired
      db.update(bookings).set({
        status: 'expired',
        paymentStatus: 'failed',
        cancelledAt: now,
        updatedAt: now,
      }).where(eq(bookings.id, b.id)),
    ])
    console.log(`[cron] Released booking ${b.reference}`)
  }

  return { ok: true, released: expiredBookings.length }
})
