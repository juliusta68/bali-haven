/**
 * GET /api/areas?locale=id|en
 * Returns all areas with villa counts and cover image.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { getAreasWithCounts } from '#server/database/queries'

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
  const areas = await getAreasWithCounts(db)
  const localized = areas.map((a) => ({
    ...a,
    name: parsed.data.locale === 'en' ? a.nameEn : a.nameId,
    description: parsed.data.locale === 'en' ? a.descriptionEn : a.descriptionId,
  }))

  return { ok: true as const, data: localized }
})
