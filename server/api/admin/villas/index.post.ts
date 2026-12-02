/**
 * POST /api/admin/villas
 * Create a new villa (draft by default). Returns the new villa ID.
 */
import { z } from 'zod'
import { ulid } from 'ulid'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villas, villaTranslations, areas } from '#server/database/schema'

const BodySchema = z.object({
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/, 'slug must be lowercase, hyphens, numbers only'),
  areaId: z.string().min(1),
  basePriceIdr: z.number().int().min(0),
  bedrooms: z.number().int().min(0).max(20).default(1),
  bathrooms: z.number().int().min(0).max(20).default(1),
  maxGuests: z.number().int().min(1).max(50).default(2),
  sizeSqm: z.number().int().min(0).optional(),
  cleaningFeeIdr: z.number().int().min(0).default(0),
  serviceFeeIdr: z.number().int().min(0).default(0),
  extraGuestFeeIdr: z.number().int().min(0).default(0),
  baseGuestsIncluded: z.number().int().min(0).max(50).default(2),
  taxRateBps: z.number().int().min(0).max(10000).default(1000),
  minNights: z.number().int().min(1).max(30).default(1),
  maxNights: z.number().int().min(1).max(90).default(30),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().max(300).optional(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
})

export default defineEventHandler(async (event) => {
  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_body', message: parsed.error.message } }
  }
  const input = parsed.data

  const db = useDb(event)
  const id = ulid()
  const now = new Date()

  await db.insert(villas).values({
    id,
    slug: input.slug,
    areaId: input.areaId,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    maxGuests: input.maxGuests,
    sizeSqm: input.sizeSqm ?? null,
    basePriceIdr: input.basePriceIdr,
    currency: 'IDR',
    cleaningFeeIdr: input.cleaningFeeIdr,
    serviceFeeIdr: input.serviceFeeIdr,
    extraGuestFeeIdr: input.extraGuestFeeIdr,
    baseGuestsIncluded: input.baseGuestsIncluded,
    taxRateBps: input.taxRateBps,
    minNights: input.minNights,
    maxNights: input.maxNights,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    address: input.address ?? null,
    published: input.published,
    featured: input.featured,
    createdAt: now,
    updatedAt: now,
  })

  // Create empty translations (admin fills them in the edit form)
  await db.batch([
    db.insert(villaTranslations).values({
      villaId: id,
      locale: 'id',
      name: input.slug,
      summary: null,
      description: null,
      createdAt: now,
    }),
    db.insert(villaTranslations).values({
      villaId: id,
      locale: 'en',
      name: input.slug,
      summary: null,
      description: null,
      createdAt: now,
    }),
  ])

  return { ok: true as const, data: { id, slug: input.slug } }
})
