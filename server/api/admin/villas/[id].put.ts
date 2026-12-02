/**
 * PUT /api/admin/villas/[id]
 * Update villa fields + translations (ID/EN) in one call.
 */
import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villas, villaTranslations } from '#server/database/schema'

const TranslationSchema = z.object({
  name: z.string().min(1).max(200),
  summary: z.string().max(500).optional(),
  description: z.string().max(5000).optional(),
})

const BodySchema = z.object({
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
  areaId: z.string().min(1).optional(),
  bedrooms: z.number().int().min(0).max(20).optional(),
  bathrooms: z.number().int().min(0).max(20).optional(),
  maxGuests: z.number().int().min(1).max(50).optional(),
  sizeSqm: z.number().int().min(0).optional(),
  basePriceIdr: z.number().int().min(0).optional(),
  cleaningFeeIdr: z.number().int().min(0).optional(),
  serviceFeeIdr: z.number().int().min(0).optional(),
  extraGuestFeeIdr: z.number().int().min(0).optional(),
  baseGuestsIncluded: z.number().int().min(0).max(50).optional(),
  taxRateBps: z.number().int().min(0).max(10000).optional(),
  minNights: z.number().int().min(1).max(30).optional(),
  maxNights: z.number().int().min(1).max(90).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().max(300).optional(),
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
  translations: z.object({
    id: TranslationSchema.optional(),
    en: TranslationSchema.optional(),
  }).optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing id' })

  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    return createError({ statusCode: 400, statusMessage: parsed.error.message })
  }
  const input = parsed.data

  const db = useDb(event)
  const now = new Date()

  // Extract translation updates
  const { translations, ...villaFields } = input

  // Update villa fields (only non-undefined)
  const updateData: Record<string, any> = { updatedAt: now }
  for (const [k, v] of Object.entries(villaFields)) {
    if (v !== undefined) updateData[k] = v
  }
  if (Object.keys(updateData).length > 1) {
    await db.update(villas).set(updateData).where(eq(villas.id, id))
  }

  // Update translations
  if (translations) {
    for (const locale of ['id', 'en'] as const) {
      const tr = translations[locale]
      if (!tr) continue
      const existing = await db
        .select()
        .from(villaTranslations)
        .where(and(eq(villaTranslations.villaId, id), eq(villaTranslations.locale, locale)))
        .get()

      if (existing) {
        await db.update(villaTranslations)
          .set({
            name: tr.name,
            summary: tr.summary ?? null,
            description: tr.description ?? null,
          })
          .where(eq(villaTranslations.id, existing.id))
      } else {
        await db.insert(villaTranslations).values({
          villaId: id,
          locale,
          name: tr.name,
          summary: tr.summary ?? null,
          description: tr.description ?? null,
          createdAt: now,
        })
      }
    }
  }

  return { ok: true as const, data: { id } }
})
