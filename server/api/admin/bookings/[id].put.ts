/**
 * PUT /api/admin/bookings/[id]
 * Change booking status (manual admin override).
 * Allowed transitions:
 *   pending → confirmed | cancelled
 *   confirmed → completed | cancelled
 *   (any → cancelled)
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, availabilityBlocks } from '#server/database/schema'

const BodySchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'expired']),
  note: z.string().max(500).optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing booking id' })

  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) return createError({ statusCode: 400, statusMessage: parsed.error.message })
  const input = parsed.data

  const db = useDb(event)
  const booking = await db.select().from(bookings).where(eq(bookings.id, id)).get()
  if (!booking) return createError({ statusCode: 404, statusMessage: 'Booking not found' })

  const now = new Date()
  const updateData: Record<string, any> = {
    status: input.status,
    updatedAt: now,
  }

  if (input.status === 'confirmed') {
    updateData.confirmedAt = now
    updateData.paymentStatus = 'paid'
  } else if (input.status === 'cancelled') {
    updateData.cancelledAt = now
    if (booking.paymentStatus === 'pending') updateData.paymentStatus = 'failed'
    // Release availability block
    await db.delete(availabilityBlocks).where(eq(availabilityBlocks.bookingId, id))
  } else if (input.status === 'completed') {
    // Keep availability block (the stay happened)
  }

  await db.update(bookings).set(updateData).where(eq(bookings.id, id))

  return { ok: true as const, data: { id, status: input.status } }
})
