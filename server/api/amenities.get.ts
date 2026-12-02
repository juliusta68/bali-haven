/**
 * GET /api/amenities?locale=id|en
 * Returns all amenities grouped by category, for the filter sidebar.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { getAllAmenities, type Locale } from '#server/database/queries'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
})

export default defineEventHandler(async (event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: 'Invalid locale' } }
  }

  const db = useDb(event)
  const items = await getAllAmenities(db, parsed.data.locale as Locale)

  // Group by category
  const grouped = items.reduce<Record<string, typeof items>>((acc, a) => {
    ;(acc[a.category] ||= []).push(a)
    return acc
  }, {})

  return { ok: true as const, data: { items, grouped } }
})
