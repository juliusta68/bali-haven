/**
 * GET /api/admin/villas/[id]
 * Get full villa data for editing (including translations, images, amenities, rates, blocks).
 */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import {
  villas, villaTranslations, villaImages, villaAmenities, amenities,
  seasonalRates, availabilityBlocks, areas,
} from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing id' })

  const db = useDb(event)

  const villa = await db.select().from(villas).where(eq(villas.id, id)).get()
  if (!villa) return createError({ statusCode: 404, statusMessage: 'Villa not found' })

  const [translations, images, amenityLinks, rates, blocks, area] = await Promise.all([
    db.select().from(villaTranslations).where(eq(villaTranslations.villaId, id)).all(),
    db.select().from(villaImages).where(eq(villaImages.villaId, id)).orderBy(villaImages.position).all(),
    db
      .select({
        slug: amenities.slug,
        nameId: amenities.nameId,
        nameEn: amenities.nameEn,
        icon: amenities.icon,
        category: amenities.category,
      })
      .from(villaAmenities)
      .innerJoin(amenities, eq(villaAmenities.amenityId, amenities.id))
      .where(eq(villaAmenities.villaId, id))
      .all(),
    db.select().from(seasonalRates).where(eq(seasonalRates.villaId, id)).orderBy(seasonalRates.startDate).all(),
    db.select().from(availabilityBlocks).where(eq(availabilityBlocks.villaId, id)).orderBy(availabilityBlocks.startDate).all(),
    db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
  ])

  return {
    ok: true as const,
    data: {
      ...villa,
      area: area ? { slug: area.slug, nameId: area.nameId, nameEn: area.nameEn } : null,
      translations: {
        id: translations.find((t) => t.locale === 'id'),
        en: translations.find((t) => t.locale === 'en'),
      },
      images,
      amenities: amenityLinks,
      seasonalRates: rates,
      availabilityBlocks: blocks,
    },
  }
})
