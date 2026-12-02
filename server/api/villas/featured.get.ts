/**
 * GET /api/villas/featured?locale=id|en&limit=4
 * Returns featured villas for the home page.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { getFeaturedVillas } from '#server/database/queries'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
  limit: z.coerce.number().int().positive().max(12).default(4),
})

export default defineEventHandler(async (event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: 'Invalid params' } }
  }

  const db = useDb(event)
  const items = await getFeaturedVillas(db, parsed.data.locale, parsed.data.limit)
  return { ok: true as const, data: { items } }
})
