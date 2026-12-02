/**
 * POST /api/admin/villas/[id]/rates
 * Add a seasonal rate for a villa.
 */
import { z } from 'zod'
import { nanoid } from 'nanoid'
import { useDb } from '#server/database/client'
import { seasonalRates } from '#server/database/schema'

const BodySchema = z.object({
  name: z.string().min(1).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  priceIdr: z.number().int().min(0),
  minNights: z.number().int().min(1).max(30).optional(),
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
  const rateId = nanoid(10)

  await db.insert(seasonalRates).values({
    id: rateId,
    villaId: id,
    name: input.name,
    startDate: input.startDate,
    endDate: input.endDate,
    priceIdr: input.priceIdr,
    currency: 'IDR',
    minNights: input.minNights ?? null,
    createdAt: new Date(),
  })

  return { ok: true as const, data: { id: rateId } }
})
