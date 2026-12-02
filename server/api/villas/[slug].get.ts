/**
 * GET /api/villas/:slug?locale=id|en
 * Returns full villa detail with translations, images, amenities, seasonal rates.
 * Also includes schema.org VacationRental JSON-LD for SEO.
 */
import { z } from 'zod'
import { useDb } from '#server/database/client'
import { getVillaBySlug, type Locale } from '#server/database/queries'
import { formatIDR } from '#shared/utils'

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
})

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  if (!slug) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'missing_slug', message: 'Missing slug' } }
  }

  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: 'Invalid locale' } }
  }

  const db = useDb(event)
  const villa = await getVillaBySlug(db, slug, parsed.data.locale as Locale)
  if (!villa) {
    setResponseStatus(event, 404)
    return { ok: false as const, error: { code: 'not_found', message: 'Villa not found' } }
  }

  // Build schema.org VacationRental JSON-LD
  const siteUrl = useRuntimeConfig().public.siteUrl || 'https://bali-haven.id'
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VacationRental',
    name: villa.name,
    description: villa.summary || villa.description || '',
    url: `${siteUrl}/villas/${villa.slug}`,
    image: villa.images.map((i) => i.url),
    address: {
      '@type': 'PostalAddress',
      addressLocality: villa.areaName,
      addressRegion: 'Bali',
      addressCountry: 'ID',
      streetAddress: villa.address || '',
    },
    geo:
      villa.latitude && villa.longitude
        ? {
            '@type': 'GeoCoordinates',
            latitude: villa.latitude,
            longitude: villa.longitude,
          }
        : undefined,
    numberOfRooms: villa.bedrooms,
    numberOfBathroomsTotal: villa.bathrooms,
    occupancy: { '@type': 'QuantitativeValue', maxValue: villa.maxGuests },
    floorSize: villa.sizeSqm ? { '@type': 'QuantitativeValue', value: villa.sizeSqm, unitCode: 'MTK' } : undefined,
    amenityFeature: villa.amenities.map((a) => ({
      '@type': 'LocationFeatureSpecification',
      name: a.name,
    })),
    offers: {
      '@type': 'Offer',
      price: villa.basePriceIdr,
      priceCurrency: villa.currency,
      availability: 'https://schema.org/InStock',
    },
  }

  return { ok: true as const, data: villa, schema }
})
