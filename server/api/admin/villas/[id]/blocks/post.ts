/**
 * POST /api/admin/villas/[id]/blocks
 * Add an availability block (maintenance, owner stay, holiday).
 */
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { useDb } from '#server/database/client'
import { availabilityBlocks } from '#server/database/schema'

const BodySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.enum(['maintenance', 'owner', 'holiday']).default('maintenance'),
  note: z.string().max(300).optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing villa id' })

  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) return createError({ statusCode: 400, statusMessage: parsed.error.message })
  const input = parsed.data

  if (input.endDate <= input.startDate) {
    return createError({ statusCode: 400, statusMessage: 'endDate must be after startDate' })
  }

  const db = useDb(event)
  const blockId = nanoid(10)

  await db.insert(availabilityBlocks).values({
    id: blockId,
    villaId: id,
    startDate: input.startDate,
    endDate: input.endDate,
    reason: input.reason,
    bookingId: null,
    note: input.note ?? null,
    createdAt: new Date(),
  })

  return { ok: true as const, data: { id: blockId } }
})
