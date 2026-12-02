/**
 * GET /api/availability/:villaId?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD
 * Returns availability + any conflicting blocks.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { checkAvailability } from '#server/database/queries'

const QuerySchema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
})

export default defineEventHandler(async (event) => {
  const villaId = getRouterParam(event, 'villaId')
  if (!villaId) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_villa_id', message: 'Missing villaId' } }
  }

  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: 'checkIn and checkOut required as YYYY-MM-DD' } }
  }

  const { checkIn, checkOut } = parsed.data
  if (checkOut <= checkIn) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_range', message: 'checkOut must be after checkIn' } }
  }

  const db = useDb(event)
  const result = await checkAvailability(db, villaId, checkIn, checkOut)
  return { ok: true as const, data: result }
})
