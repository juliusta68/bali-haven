/**
 * GET /api/availability/calendar/:villaId?month=YYYY-MM
 * Returns a month grid with availability + price per day.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { getAvailabilityCalendar } from '#server/database/queries'

const QuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Must be YYYY-MM'),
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
    return { ok: false as const, error: { code: 'invalid_query', message: 'month required as YYYY-MM' } }
  }

  const db = useDb(event)
  const calendar = await getAvailabilityCalendar(db, villaId, parsed.data.month)
  if (!calendar) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Villa not found' } }
  }

  return { ok: true as const, data: calendar }
})
