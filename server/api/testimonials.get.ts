/**
 * GET /api/testimonials?locale=id|en
 * Returns static testimonials for the home page.
 * In production these would come from a `testimonials` table; for now they are
 * curated static data with i18n.
 */
import { z } from 'zod'

const TESTIMONIALS = {
  id: [
    {
      id: 't1',
      name: 'Sarah Wijaya',
      location: 'Jakarta',
      rating: 5,
      villaSlug: 'villa-petitenget-seminyak',
      title: 'Liburan bulan madu yang sempurna',
      body: 'Villa Petitenget melampaui ekspektasi kami. Butlernya sangat perhatian, kolam infinity menghadap sunset yang luar biasa, dan lokasinya tidak bisa lebih strategis. Tim Bali Haven sangat responsif dari awal booking sampai check-out.',
      avatar: 'SW',
    },
    {
      id: 't2',
      name: 'David Chen',
      location: 'Singapura',
      rating: 5,
      villaSlug: 'villa-uluwatu-cliff',
      title: 'Keluarga besar kami jatuh cinta',
      body: 'Kami 10 orang di Villa Uluwatu Cliff. Pemandangan tebing ke Samudra Hindia tidak ada duanya. Koki pribadi masak seafood segar setiap malam. Anak-anak tidak mau pulang!',
      avatar: 'DC',
    },
    {
      id: 't3',
      name: 'Anya Kusuma',
      location: 'Sydney',
      rating: 5,
      villaSlug: 'villa-alam-ubud',
      title: 'Damai di tengah sawah Ubud',
      body: 'Villa Alam Ubud adalah pelarian dari hiruk-pikuk. Bangun pagi dengan suara burung dan kabut di sawah. Stafnya membantu kami menjelajah Ubud dengan driver pribadi. Tidak sabar kembali.',
      avatar: 'AK',
    },
  ],
  en: [
    {
      id: 't1',
      name: 'Sarah Wijaya',
      location: 'Jakarta',
      rating: 5,
      villaSlug: 'villa-petitenget-seminyak',
      title: 'A perfect honeymoon',
      body: 'Villa Petitenget exceeded our expectations. The butler was attentive, the infinity pool faces an incredible sunset, and the location could not be more strategic. The Bali Haven team was responsive from booking to checkout.',
      avatar: 'SW',
    },
    {
      id: 't2',
      name: 'David Chen',
      location: 'Singapore',
      rating: 5,
      villaSlug: 'villa-uluwatu-cliff',
      title: 'Our extended family fell in love',
      body: 'We were 10 people at Villa Uluwatu Cliff. The cliff view of the Indian Ocean is unmatched. The private chef cooked fresh seafood every night. The kids refused to leave!',
      avatar: 'DC',
    },
    {
      id: 't3',
      name: 'Anya Kusuma',
      location: 'Sydney',
      rating: 5,
      villaSlug: 'villa-alam-ubud',
      title: 'Peace among Ubud rice fields',
      body: 'Villa Alam Ubud was an escape from the bustle. Waking up to birdsong and mist over the paddies. The staff helped us explore Ubud with a private driver. Can’t wait to return.',
      avatar: 'AK',
    },
  ],
} as const

const QuerySchema = z.object({
  locale: z.enum(['id', 'en']).default('id'),
})

export default defineEventHandler((event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_query', message: 'Invalid locale' } }
  }
  return {
    ok: true as const,
    data: { items: TESTIMONIALS[parsed.data.locale] },
  }
})
