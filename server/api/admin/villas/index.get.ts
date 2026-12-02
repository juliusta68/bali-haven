/**
 * GET /api/admin/villas
 * List all villas (including unpublished) for admin table.
 */
import { z } from 'zod'
import { asc, eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villas, areas, villaTranslations, villaImages } from '#server/database/schema'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
})

export default defineEventHandler(async (event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  const loc = parsed.success ? parsed.data.locale : 'id'

  const db = useDb(event)

  const rows = await db
    .select({
      id: villas.id,
      slug: villas.slug,
      areaId: villas.areaId,
      areaSlug: areas.slug,
      areaNameId: areas.nameId,
      areaNameEn: areas.nameEn,
      bedrooms: villas.bedrooms,
      maxGuests: villas.maxGuests,
      basePriceIdr: villas.basePriceIdr,
      published: villas.published,
      featured: villas.featured,
      deletedAt: villas.deletedAt,
      createdAt: villas.createdAt,
      translationName: villaTranslations.name,
    })
    .from(villas)
    .leftJoin(areas, eq(villas.areaId, areas.id))
    .leftJoin(villaTranslations, eq(villaTranslations.villaId, villas.id))
    .orderBy(asc(villas.slug))
    .all()

  // Dedupe (leftJoin translations may create dupes if missing)
  const seen = new Set<string>()
  const items = rows
    .filter((r) => {
      if (seen.has(r.id)) return false
      seen.add(r.id)
      return true
    })
    .map((r) => ({
      ...r,
      areaName: loc === 'en' ? r.areaNameEn : r.areaNameId,
      name: r.translationName || r.slug,
      status: r.deletedAt ? 'deleted' : r.published ? 'published' : 'draft',
    }))

  return { ok: true as const, data: { items } }
})
