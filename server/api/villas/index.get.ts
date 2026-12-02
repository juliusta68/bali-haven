/**
 * GET /api/villas
 * Query params:
 *   locale=id|en            (default: id)
 *   area=canggu|seminyak|…  (optional)
 *   bedroomsMin=2           (optional)
 *   bedroomsMax=5           (optional)
 *   guestsMin=4             (optional)
 *   priceMinIdr=2000000     (optional)
 *   priceMaxIdr=10000000    (optional)
 *   amenities=wifi,pool,chef  (optional, comma-separated)
 *   availableFrom=2026-12-01 (optional, YYYY-MM-DD)
 *   availableTo=2026-12-05   (optional, exclusive checkout)
 *   featuredOnly=true        (optional)
 *   sort=featured|price_asc|price_desc|bedrooms_desc|newest  (default: featured)
 *   page=1&pageSize=12
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { listVillas, type VillaSortOption } from '#server/database/queries'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
  area: z.string().optional(),
  bedroomsMin: z.coerce.number().int().min(0).max(20).optional(),
  bedroomsMax: z.coerce.number().int().min(0).max(20).optional(),
  guestsMin: z.coerce.number().int().min(1).max(50).optional(),
  priceMinIdr: z.coerce.number().int().nonnegative().optional(),
  priceMaxIdr: z.coerce.number().int().nonnegative().optional(),
  amenities: z.string().optional(), // comma-separated
  availableFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
    .optional(),
  availableTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
    .optional(),
  featuredOnly: z.enum(['true', 'false']).default('false'),
  sort: z.enum(['featured', 'price_asc', 'price_desc', 'bedrooms_desc', 'newest']).default('featured'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(12),
})

export default defineEventHandler(async (event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return {
      ok: false as const,
      error: { code: 'invalid_query', message: 'Invalid query params', details: parsed.error.flatten() },
    }
  }
  const q = parsed.data

  if ((q.availableFrom && !q.availableTo) || (!q.availableFrom && q.availableTo)) {
    setResponseStatus(event, 400)
    return {
      ok: false as const,
      error: { code: 'incomplete_date_range', message: 'Provide both availableFrom and availableTo' },
    }
  }

  const amenities = q.amenities ? q.amenities.split(',').map((s) => s.trim()).filter(Boolean) : undefined

  const db = useDb(event)
  const result = await listVillas(db, {
    locale: q.locale,
    areaSlug: q.area,
    bedroomsMin: q.bedroomsMin,
    bedroomsMax: q.bedroomsMax,
    guestsMin: q.guestsMin,
    priceMinIdr: q.priceMinIdr,
    priceMaxIdr: q.priceMaxIdr,
    amenities,
    availableFrom: q.availableFrom,
    availableTo: q.availableTo,
    featuredOnly: q.featuredOnly === 'true',
    sort: q.sort as VillaSortOption,
    page: q.page,
    pageSize: q.pageSize,
  })

  return { ok: true as const, data: result }
})
