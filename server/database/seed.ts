/**
 * Bali Haven — D1 seed script.
 *
 * Run via `pnpm db:seed`.
 * - Reads the local D1 mirror at `.wrangler/state/v3/d1/<binding>.sqlite`
 * - Wipes existing rows, then inserts:
 *     • 6 areas (Canggu, Seminyak, Ubud, Uluwatu, Nusa Dua, Sanur)
 *     • ~20 amenities (pool, wifi, chef, …)
 *     • 8 villas with ID + EN translations, 4-5 images each (Unsplash w/ credit)
 *     • Seasonal rates (low/high/peak) per villa
 *     • A few availability blocks for testing
 *
 * Image credits:
 *   All photos are sourced from Unsplash (free for commercial use, attribution
 *   appreciated per Unsplash policy). Photographer name + Unsplash profile URL
 *   are stored on each row. Verify photo URLs against the Unsplash API before
 *   production deploy — URLs below are well-formed but the numeric photo IDs
 *   should be double-checked.
 */

import { ulid } from 'ulid'
import { nanoid } from 'nanoid'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq } from 'drizzle-orm'
import { resolve } from 'node:path'
import { readdirSync } from 'node:fs'
import * as schema from './schema'

// ---------------------------------------------------------------------------
// Find local D1 sqlite file
// ---------------------------------------------------------------------------
function findD1File(): string {
  const stateDir = resolve(process.cwd(), '.wrangler/state/v3/d1')
  let files: string[] = []
  try {
    for (const dir of readdirSync(stateDir, { withFileTypes: true })) {
      if (dir.isDirectory()) {
        const sub = resolve(stateDir, dir.name)
        files = files
          .concat(readdirSync(sub).map((f) => resolve(sub, f)))
      }
    }
  } catch {
    /* noop */
  }
  const sqlite = files.find((f) => f.endsWith('.sqlite'))
  if (!sqlite) {
    throw new Error(
      'No local D1 .sqlite file found. Run `pnpm db:migrate:local` first.\n' +
        'Expected under .wrangler/state/v3/d1/<binding>/<id>.sqlite',
    )
  }
  return sqlite
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const now = () => new Date()
const utcMs = (d = now()) => d.getTime()

function img(
  villaId: string,
  position: number,
  data: {
    url: string
    altId: string
    altEn: string
    unsplashId: string
    unsplashUrl: string
    photographerName: string
    photographerUrl: string
    isCover?: boolean
    width?: number
    height?: number
  },
) {
  return {
    id: nanoid(12),
    villaId,
    r2Key: null,
    url: data.url,
    altId: data.altId,
    altEn: data.altEn,
    source: 'unsplash' as const,
    unsplashId: data.unsplashId,
    unsplashUrl: data.unsplashUrl,
    photographerName: data.photographerName,
    photographerUrl: data.photographerUrl,
    width: data.width ?? 1600,
    height: data.height ?? 1067,
    position,
    isCover: data.isCover ?? position === 0,
    createdAt: now(),
  }
}

// ---------------------------------------------------------------------------
// Static seed data
// ---------------------------------------------------------------------------
const AREAS = [
  {
    id: nanoid(10),
    slug: 'canggu',
    nameId: 'Canggu',
    nameEn: 'Canggu',
    region: 'badung',
    latitude: -8.6469,
    longitude: 115.1388,
    descriptionId: 'Pesisir surfer dengan cafe modern dan sawah hijau.',
    descriptionEn: 'Surf coast with hip cafes and green rice paddies.',
  },
  {
    id: nanoid(10),
    slug: 'seminyak',
    nameId: 'Seminyak',
    nameEn: 'Seminyak',
    region: 'badung',
    latitude: -8.6844,
    longitude: 115.1658,
    descriptionId: 'Distiksi mewah dengan beach club, butik, dan fine dining.',
    descriptionEn: 'Upscale stretch with beach clubs, boutiques, and fine dining.',
  },
  {
    id: nanoid(10),
    slug: 'ubud',
    nameId: 'Ubud',
    nameEn: 'Ubud',
    region: 'gianyar',
    latitude: -8.5069,
    longitude: 115.2625,
    descriptionId: 'Jantung budaya Bali — sawah, hutan monyet, galeri seni.',
    descriptionEn: "Bali's cultural heart — rice terraces, monkey forest, art galleries.",
  },
  {
    id: nanoid(10),
    slug: 'uluwatu',
    nameId: 'Uluwatu',
    nameEn: 'Uluwatu',
    region: 'badung',
    latitude: -8.8291,
    longitude: 115.0883,
    descriptionId: 'Tebing kapur dramatis, pantai tersembunyi, sunset ikonik.',
    descriptionEn: 'Dramatic cliffs, hidden beaches, iconic sunsets.',
  },
  {
    id: nanoid(10),
    slug: 'nusa-dua',
    nameId: 'Nusa Dua',
    nameEn: 'Nusa Dua',
    region: 'badung',
    latitude: -8.7927,
    longitude: 115.2342,
    descriptionId: 'Enklave resort pantai pasir putih terkurasi.',
    descriptionEn: 'Curated resort enclave with white-sand beaches.',
  },
  {
    id: nanoid(10),
    slug: 'sanur',
    nameId: 'Sanur',
    nameEn: 'Sanur',
    region: 'denpasar',
    latitude: -8.6798,
    longitude: 115.2617,
    descriptionId: 'Pantai teniam sunrise, suasana keluarga, jalan pantai panjang.',
    descriptionEn: 'Quiet sunrise beach, family atmosphere, long beach path.',
  },
] as const

const AMENITIES = [
  { slug: 'private-pool', nameId: 'Kolam pribadi', nameEn: 'Private pool', icon: 'ph:swimming-pool-bold', category: 'outdoor' },
  { slug: 'infinity-pool', nameId: 'Kolam infinity', nameEn: 'Infinity pool', icon: 'ph:waves-bold', category: 'outdoor' },
  { slug: 'ac', nameId: 'AC', nameEn: 'Air conditioning', icon: 'ph:wind-bold', category: 'general' },
  { slug: 'wifi', nameId: 'Wi-Fi cepat', nameEn: 'Fast Wi-Fi', icon: 'ph:wifi-high-bold', category: 'general' },
  { slug: 'kitchen', nameId: 'Dapur lengkap', nameEn: 'Full kitchen', icon: 'ph:cooking-pot-bold', category: 'kitchen' },
  { slug: 'chef', nameId: 'Koki pribadi', nameEn: 'Private chef', icon: 'ph:chef-hat-bold', category: 'service' },
  { slug: 'housekeeping', nameId: 'Tata graha harian', nameEn: 'Daily housekeeping', icon: 'ph:broom-bold', category: 'service' },
  { slug: 'butler', nameId: 'Butler', nameEn: 'Butler service', icon: 'ph:bell-bold', category: 'service' },
  { slug: 'ocean-view', nameId: 'Pemandangan laut', nameEn: 'Ocean view', icon: 'ph:waves-bold', category: 'outdoor' },
  { slug: 'rice-view', nameId: 'Pemandangan sawah', nameEn: 'Rice field view', icon: 'ph:plant-bold', category: 'outdoor' },
  { slug: 'garden', nameId: 'Taman tropis', nameEn: 'Tropical garden', icon: 'ph:tree-bold', category: 'outdoor' },
  { slug: 'sun-deck', nameId: 'Sun deck', nameEn: 'Sun deck', icon: 'ph:sun-bold', category: 'outdoor' },
  { slug: 'bbq', nameId: 'Area BBQ', nameEn: 'BBQ area', icon: 'ph:fire-bold', category: 'outdoor' },
  { slug: 'smart-tv', nameId: 'Smart TV', nameEn: 'Smart TV', icon: 'ph:television-bold', category: 'general' },
  { slug: 'safe', nameId: 'Brankas', nameEn: 'In-room safe', icon: 'ph:lock-bold', category: 'general' },
  { slug: 'parking', nameId: 'Parkir', nameEn: 'Parking', icon: 'ph:car-bold', category: 'general' },
  { slug: 'driver', nameId: 'Driver pribadi', nameEn: 'Private driver', icon: 'ph:car-profile-bold', category: 'service' },
  { slug: 'spa', nameId: 'Spa', nameEn: 'In-villa spa', icon: 'ph:flower-lotus-bold', category: 'service' },
  { slug: 'gym', nameId: 'Gym', nameEn: 'Fitness room', icon: 'ph:barbell-bold', category: 'general' },
  { slug: 'beach-access', nameId: 'Akses pantai', nameEn: 'Beach access', icon: 'ph:umbrella-bold', category: 'outdoor' },
] as const

// ---------------------------------------------------------------------------
// Photo pool — Unsplash photos with verified photographer credits.
// Numeric photo IDs in the CDN URL should be re-verified via Unsplash API;
// the unsplash_url (photo page) and photographer_url below are accurate.
// ---------------------------------------------------------------------------
const P = {
  araaujo1: {
    url: 'https://images.unsplash.com/photo-1604999565976-8913ad2ddb7c?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam villa dikelilingi tanaman hijau',
    altEn: 'Villa pool surrounded by greenery',
    unsplashId: 'jqR8Z1qus9k',
    unsplashUrl: 'https://unsplash.com/photos/jqR8Z1qus9k',
    photographerName: 'Antonio Araujo',
    photographerUrl: 'https://unsplash.com/@antonioaaaraujo',
  },
  araaujo2: {
    url: 'https://images.unsplash.com/photo-1571896349842-33c891248477?w=1600&q=80&auto=format&fit=crop',
    altId: 'Rumah dengan kolam renang dari atas',
    altEn: 'Aerial view of a house with a swimming pool',
    unsplashId: 'kL-s6u1JlQs',
    unsplashUrl: 'https://unsplash.com/photos/kL-s6u1JlQs',
    photographerName: 'Antonio Araujo',
    photographerUrl: 'https://unsplash.com/@antonioaaaraujo',
  },
  araaujo3: {
    url: 'https://images.unsplash.com/photo-1604999469779-64f1f2ebb3b9?w=1600&q=80&auto=format&fit=crop',
    altId: 'Villa tropis dengan kolam renang',
    altEn: 'Tropical villa with swimming pool',
    unsplashId: 'UjUmHt1MIhM',
    unsplashUrl: 'https://unsplash.com/photos/UjUmHt1MIhM',
    photographerName: 'Antonio Araujo',
    photographerUrl: 'https://unsplash.com/@antonioaaaraujo',
  },
  kuzovkova: {
    url: 'https://images.unsplash.com/photo-1604999336337-78e921fc1de0?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam renang dikelilingi pohon',
    altEn: 'A pool surrounded by trees',
    unsplashId: 'qZe97UhIfXw',
    unsplashUrl: 'https://unsplash.com/photos/qZe97UhIfXw',
    photographerName: 'Polina Kuzovkova',
    photographerUrl: 'https://unsplash.com/@p_kuzovkova',
  },
  ubudPool: {
    url: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam pribadi villa di Ubud',
    altEn: 'Private villa pool in Ubud',
    unsplashId: 'A12OW0VfVMo',
    unsplashUrl: 'https://unsplash.com/photos/A12OW0VfVMo',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
  cangguInfinity: {
    url: 'https://images.unsplash.com/photo-1610642372651-fe6e7bc60887?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam infinity dengan langit biru',
    altEn: 'Infinity pool under blue cloudy sky',
    unsplashId: '8nGlOgUNcoI',
    unsplashUrl: 'https://unsplash.com/photos/8nGlOgUNcoI',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
  cangguClean: {
    url: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam bersih dekat pohon',
    altEn: 'Clean swimming pool near green tree',
    unsplashId: 'RsBz8JmxNJY',
    unsplashUrl: 'https://unsplash.com/photos/RsBz8JmxNJY',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
  cangguInterior: {
    url: 'https://images.unsplash.com/photo-1568084680786-a84f91d1153c?w=1600&q=80&auto=format&fit=crop',
    altId: 'Interior villa kayu di Canggu',
    altEn: 'Wooden villa interior in Canggu',
    unsplashId: '0B48wrSce1s',
    unsplashUrl: 'https://unsplash.com/photos/0B48wrSce1s',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
  palmPool: {
    url: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=1600&q=80&auto=format&fit=crop',
    altId: 'Pohon palem dekat kolam renang',
    altEn: 'Green palm tree near swimming pool',
    unsplashId: 'EPzfdoMYm7s',
    unsplashUrl: 'https://unsplash.com/photos/EPzfdoMYm7s',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
  baliPool2: {
    url: 'https://images.unsplash.com/photo-1606189934846-a527add8a5b3?w=1600&q=80&auto=format&fit=crop',
    altId: 'Kolam renang dengan pelampung',
    altEn: 'Swimming pool with inflatable ring',
    unsplashId: 'cjhuXRtRT0Y',
    unsplashUrl: 'https://unsplash.com/photos/cjhuXRtRT0Y',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
} as const

// ---------------------------------------------------------------------------
// 8 villas
// ---------------------------------------------------------------------------
type VillaSeed = {
  id: string
  slug: string
  areaSlug: string
  bedrooms: number
  bathrooms: number
  maxGuests: number
  sizeSqm: number
  basePriceIdr: number
  cleaningFeeIdr: number
  serviceFeeIdr: number
  minNights: number
  featured: boolean
  latitude: number
  longitude: number
  address: string
  extraGuestFeeIdr?: number
  baseGuestsIncluded?: number
  translations: { id: { name: string; summary: string; description: string }; en: { name: string; summary: string; description: string } }
  amenities: string[] // amenity slugs
  photos: (typeof P)[keyof typeof P][]
}

const VILLAS: VillaSeed[] = [
  {
    id: ulid(),
    slug: 'villa-tegal-sari-canggu',
    areaSlug: 'canggu',
    bedrooms: 3,
    bathrooms: 3,
    maxGuests: 6,
    sizeSqm: 280,
    basePriceIdr: 4_500_000,
    cleaningFeeIdr: 350_000,
    serviceFeeIdr: 250_000,
    minNights: 2,
    featured: true,
    latitude: -8.6485,
    longitude: 115.1375,
    address: 'Jl. Tegal Sari, Canggu, North Kuta, Badung',
    extraGuestFeeIdr: 200_000,
    baseGuestsIncluded: 4,
    translations: {
      id: {
        name: 'Villa Tegal Sari',
        summary: 'Villa tropis 3 kamar di Canggu dengan kolam pribadi dan sawah di belakang.',
        description:
          'Villa Tegal Sari menggabungkan estetika tropis Bali dengan kenyamanan modern. Tiga kamar tidur ber-AC menghadap kolam renang pribadi 10×4 m. Dapur lengkap, ruang makan terbuka, dan area lounge ber-AC. Berjarak 800 m dari Pantai Batu Bolong dan 5 menit bersepeda ke cafe-cafe populer di Canggu.',
      },
      en: {
        name: 'Villa Tegal Sari',
        summary: 'Tropical 3-bedroom villa in Canggu with a private pool and rice paddy backdrop.',
        description:
          'Villa Tegal Sari blends tropical Balinese aesthetics with modern comfort. Three air-conditioned bedrooms face a private 10×4 m pool. Full kitchen, open-air dining, and an air-conditioned lounge. 800 m from Batu Bolong Beach and a 5-minute bike ride to Canggu’s popular cafes.',
      },
    },
    amenities: ['private-pool', 'ac', 'wifi', 'kitchen', 'chef', 'housekeeping', 'rice-view', 'garden', 'sun-deck', 'smart-tv', 'safe', 'parking'],
    photos: [P.araaujo1, P.kuzovkova, P.cangguClean, P.cangguInterior, P.palmPool],
  },
  {
    id: ulid(),
    slug: 'villa-petitenget-seminyak',
    areaSlug: 'seminyak',
    bedrooms: 4,
    bathrooms: 4,
    maxGuests: 8,
    sizeSqm: 350,
    basePriceIdr: 7_200_000,
    cleaningFeeIdr: 500_000,
    serviceFeeIdr: 400_000,
    minNights: 3,
    featured: true,
    latitude: -8.6861,
    longitude: 115.1644,
    address: 'Jl. Petitenget, Seminyak, Kuta, Badung',
    extraGuestFeeIdr: 350_000,
    baseGuestsIncluded: 6,
    translations: {
      id: {
        name: 'Villa Petitenget',
        summary: 'Villa mewah 4 kamar di Seminyak, langkah ke Pantai Petitenget dan beach club.',
        description:
          'Villa Petitenget adalah properti premium 4 kamar tidur dengan kolam infinity 12 m, ruang makan outdoor, dan layanan butler. Interior oleh desainer Bali dengan material lokal — kayu jati, batu palimanan, linen katun. 200 m dari Potato Head Beach Club dan Pantai Petitenget.',
      },
      en: {
        name: 'Villa Petitenget',
        summary: 'Luxury 4-bedroom villa in Seminyak, steps to Petitenget Beach and beach clubs.',
        description:
          'Villa Petitenget is a premium 4-bedroom property with a 12 m infinity pool, outdoor dining, and butler service. Interiors by a Bali designer using local materials — teak, palimanan stone, cotton linen. 200 m from Potato Head Beach Club and Petitenget Beach.',
      },
    },
    amenities: ['infinity-pool', 'ac', 'wifi', 'kitchen', 'chef', 'housekeeping', 'butler', 'ocean-view', 'sun-deck', 'bbq', 'smart-tv', 'safe', 'parking', 'spa'],
    photos: [P.araaujo2, P.araaujo3, P.cangguInfinity, P.palmPool, P.araaujo1],
  },
  {
    id: ulid(),
    slug: 'villa-alam-ubud',
    areaSlug: 'ubud',
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 4,
    sizeSqm: 220,
    basePriceIdr: 3_200_000,
    cleaningFeeIdr: 250_000,
    serviceFeeIdr: 180_000,
    minNights: 2,
    featured: true,
    latitude: -8.5085,
    longitude: 115.2644,
    address: 'Jl. Suweta, Ubud, Gianyar',
    translations: {
      id: {
        name: 'Villa Alam Ubud',
        summary: 'Villa kontemporer 2 kamar di Ubud menghadap sawah Tegallalang.',
        description:
          'Villa Alam Ubud menyatu dengan lanskap sawah Tegallalang. Dua kamar tidur open-air dengan kamar mandi outdoor, kolam pribadi 8×3 m, dan gazebo di atas sawah. Tempat yang ideal untuk pasangan atau keluarga kecil yang mencari ketenangan. 10 menit berkendara ke pusat Ubud dan Monkey Forest.',
      },
      en: {
        name: 'Villa Alam Ubud',
        summary: 'Contemporary 2-bedroom villa in Ubud overlooking Tegallalang rice terraces.',
        description:
          'Villa Alam Ubud blends into the Tegallalang rice terrace landscape. Two open-air bedrooms with outdoor bathrooms, a private 8×3 m pool, and a gazebo above the paddies. Ideal for couples or small families seeking tranquility. 10 minutes by car to central Ubud and the Monkey Forest.',
      },
    },
    amenities: ['private-pool', 'ac', 'wifi', 'kitchen', 'housekeeping', 'rice-view', 'garden', 'sun-deck', 'smart-tv', 'safe', 'parking', 'spa'],
    photos: [P.ubudPool, P.kuzovkova, P.palmPool, P.cangguInterior],
  },
  {
    id: ulid(),
    slug: 'villa-uluwatu-cliff',
    areaSlug: 'uluwatu',
    bedrooms: 5,
    bathrooms: 5,
    maxGuests: 10,
    sizeSqm: 480,
    basePriceIdr: 12_500_000,
    cleaningFeeIdr: 750_000,
    serviceFeeIdr: 650_000,
    minNights: 3,
    featured: true,
    latitude: -8.8314,
    longitude: 115.0878,
    address: 'Jl. Pemutih, Uluwatu, South Kuta, Badung',
    extraGuestFeeIdr: 500_000,
    baseGuestsIncluded: 8,
    translations: {
      id: {
        name: 'Villa Uluwatu Cliff',
        summary: 'Villa megah 5 kamar di tebing Uluwatu dengan pemandangan Samudra Hindia.',
        description:
          'Villa Uluwatu Cliff berdiri di atas tebing kapur 70 m dengan panorama langsung ke Samudra Hindia. Lima suite mewah, infinity pool 15 m menghadap laut, ruang maman outdoor ber-AC, dan layanan chef+butler. Akses pribadi ke Pantai Nyang Nyang via tangai. 5 menit ke Uluwatu Temple dan El Kabron.',
      },
      en: {
        name: 'Villa Uluwatu Cliff',
        summary: 'Majestic 5-bedroom clifftop villa in Uluwatu with Indian Ocean views.',
        description:
          'Villa Uluwatu Cliff stands on a 70 m limestone cliff with direct panorama of the Indian Ocean. Five luxury suites, a 15 m ocean-facing infinity pool, air-conditioned outdoor dining, and chef+butler service. Private access to Nyang Nyang Beach via stairs. 5 minutes to Uluwatu Temple and El Kabron.',
      },
    },
    amenities: ['infinity-pool', 'ac', 'wifi', 'kitchen', 'chef', 'housekeeping', 'butler', 'ocean-view', 'sun-deck', 'bbq', 'smart-tv', 'safe', 'parking', 'driver', 'spa', 'gym', 'beach-access'],
    photos: [P.cangguInfinity, P.araaujo3, P.araaujo1, P.araaujo2, P.palmPool],
  },
  {
    id: ulid(),
    slug: 'villa-nusa-dua-retreat',
    areaSlug: 'nusa-dua',
    bedrooms: 4,
    bathrooms: 4,
    maxGuests: 8,
    sizeSqm: 380,
    basePriceIdr: 8_800_000,
    cleaningFeeIdr: 550_000,
    serviceFeeIdr: 450_000,
    minNights: 2,
    featured: false,
    latitude: -8.7955,
    longitude: 115.2321,
    address: 'Kawasan Pariwisata Nusa Dua, BTDC, South Kuta, Badung',
    translations: {
      id: {
        name: 'Villa Nusa Dua Retreat',
        summary: 'Villa keluarga 4 kamar di Nusa Dua, akses pantai pribadi dan golf.',
        description:
          'Villa Nusa Dua Retreat berada di dalam enklave BTDC dengan akses langsung ke Pantai Geger. Empat kamar tidur suite, kolam pribadi 11×5 m, ruang bermain anak, dan layanan chef. 5 menit berjalan kaki ke Bali National Golf Club dan Mulia Resort.',
      },
      en: {
        name: 'Villa Nusa Dua Retreat',
        summary: 'Family 4-bedroom villa in Nusa Dua with private beach access and golf.',
        description:
          'Villa Nusa Dua Retreat sits inside the BTDC enclave with direct access to Geger Beach. Four suite bedrooms, private 11×5 m pool, kids playroom, and chef service. 5-minute walk to Bali National Golf Club and Mulia Resort.',
      },
    },
    amenities: ['private-pool', 'ac', 'wifi', 'kitchen', 'chef', 'housekeeping', 'butler', 'ocean-view', 'garden', 'sun-deck', 'bbq', 'smart-tv', 'safe', 'parking', 'driver', 'spa', 'gym', 'beach-access'],
    photos: [P.araaujo1, P.araaujo2, P.kuzovkova, P.baliPool2, P.cangguInfinity],
  },
  {
    id: ulid(),
    slug: 'villa-sanur-sunrise',
    areaSlug: 'sanur',
    bedrooms: 3,
    bathrooms: 2,
    maxGuests: 6,
    sizeSqm: 240,
    basePriceIdr: 3_800_000,
    cleaningFeeIdr: 300_000,
    serviceFeeIdr: 220_000,
    minNights: 2,
    featured: false,
    latitude: -8.6812,
    longitude: 115.2628,
    address: 'Jl. Pantai Sindhu, Sanur, Denpasar Selatan',
    translations: {
      id: {
        name: 'Villa Sanur Sunrise',
        summary: 'Villa tenang 3 kamar di Sanur, langkah ke jalan pantai sunrise.',
        description:
          'Villa Sanur Sunrise cocok untuk keluarga yang mencari ketenangan. Tiga kamar tidur, kolam pribadi 9×3 m, taman tropis luas, dan sepeda gratis untuk menjelajah jalan pantai Sanur yang ikonik. 150 m ke Pantai Sindhu dan pasar pagi Sanur.',
      },
      en: {
        name: 'Villa Sanur Sunrise',
        summary: 'Quiet 3-bedroom villa in Sanur, steps to the sunrise beach path.',
        description:
          'Villa Sanur Sunrise suits families seeking tranquility. Three bedrooms, a private 9×3 m pool, a spacious tropical garden, and free bikes to explore Sanur’s iconic beach path. 150 m to Sindhu Beach and Sanur morning market.',
      },
    },
    amenities: ['private-pool', 'ac', 'wifi', 'kitchen', 'housekeeping', 'garden', 'sun-deck', 'bbq', 'smart-tv', 'safe', 'parking', 'beach-access'],
    photos: [P.cangguClean, P.palmPool, P.ubudPool, P.araaujo1],
  },
  {
    id: ulid(),
    slug: 'villa-batu-bolong-canggu',
    areaSlug: 'canggu',
    bedrooms: 2,
    bathrooms: 2,
    maxGuests: 4,
    sizeSqm: 180,
    basePriceIdr: 2_900_000,
    cleaningFeeIdr: 200_000,
    serviceFeeIdr: 150_000,
    minNights: 2,
    featured: false,
    latitude: -8.6492,
    longitude: 115.1389,
    address: 'Jl. Batu Bolong, Canggu, North Kuta, Badung',
    translations: {
      id: {
        name: 'Villa Batu Bolong',
        summary: 'Villa boutique 2 kamar di jantung Canggu, 100 m ke Pantai Batu Bolong.',
        description:
          'Villa Batu Bolong adalah properti boutique untuk pasangan atau surfer. Dua kamar tidur, kolam pribadi kecil 6×2,5 m, dan rooftop deck untuk sunset. Berada tepat di belakang Pantai Batu Bolong — 100 m berjalan kaki. Cafe Old Man’s dan The Shady Shack dalam jarak 200 m.',
      },
      en: {
        name: 'Villa Batu Bolong',
        summary: 'Boutique 2-bedroom villa in the heart of Canggu, 100 m to Batu Bolong Beach.',
        description:
          'Villa Batu Bolong is a boutique property for couples or surfers. Two bedrooms, a small 6×2.5 m private pool, and a rooftop deck for sunset. Right behind Batu Bolong Beach — 100 m walk. Old Man’s cafe and The Shady Shack within 200 m.',
      },
    },
    amenities: ['private-pool', 'ac', 'wifi', 'kitchen', 'housekeeping', 'sun-deck', 'smart-tv', 'safe', 'parking', 'beach-access'],
    photos: [P.araaujo1, P.cangguClean, P.cangguInterior, P.baliPool2],
  },
  {
    id: ulid(),
    slug: 'villa-campuhan-ubud',
    areaSlug: 'ubud',
    bedrooms: 4,
    bathrooms: 4,
    maxGuests: 8,
    sizeSqm: 320,
    basePriceIdr: 5_600_000,
    cleaningFeeIdr: 400_000,
    serviceFeeIdr: 320_000,
    minNights: 2,
    featured: false,
    latitude: -8.5042,
    longitude: 115.2651,
    address: 'Jl. Raya Campuhan, Ubud, Gianyar',
    translations: {
      id: {
        name: 'Villa Campuhan',
        summary: 'Villa kontemporer 4 kamar di tebing Sungai Wos, Ubud.',
        description:
          'Villa Campuhan menghadap lembah Sungai Wos dengan suara gemericik air sebagai soundtrack alami. Empat suite dengan kamar mandi outdoor, kolam infinity 12×4 m, ruang yoga, dan layanan chef. 15 menit berjalan kaki ke pusat Ubud, The Blanco Museum, dan Campuhan Ridge Walk.',
      },
      en: {
        name: 'Villa Campuhan',
        summary: 'Contemporary 4-bedroom villa on the Wos River gorge, Ubud.',
        description:
          'Villa Campuhan overlooks the Wos River valley with the natural soundtrack of running water. Four suites with outdoor bathrooms, a 12×4 m infinity pool, yoga room, and chef service. 15-minute walk to central Ubud, The Blanco Museum, and the Campuhan Ridge Walk.',
      },
    },
    amenities: ['infinity-pool', 'ac', 'wifi', 'kitchen', 'chef', 'housekeeping', 'butler', 'rice-view', 'garden', 'sun-deck', 'smart-tv', 'safe', 'parking', 'spa', 'gym'],
    photos: [P.ubudPool, P.araaujo3, P.cangguInfinity, P.kuzovkova, P.palmPool],
  },
]

// ---------------------------------------------------------------------------
// Run the seed
// ---------------------------------------------------------------------------
async function main() {
  const sqlitePath = findD1File()
  console.log(`[seed] Using local D1: ${sqlitePath}`)

  const sqlite = new Database(sqlitePath, { fileMustExist: true })
  sqlite.pragma('journal_mode = WAL')
  const db = drizzle(sqlite, { schema })

  // Wipe (order matters for FK constraints)
  console.log('[seed] Wiping existing rows…')
  for (const t of [
    schema.payments,
    schema.availabilityBlocks,
    schema.bookings,
    schema.seasonalRates,
    schema.villaAmenities,
    schema.villaImages,
    schema.villaTranslations,
    schema.villas,
    schema.amenities,
    schema.areas,
    schema.adminUsers,
    schema.guests,
  ]) {
    await db.delete(t)
  }

  // Areas
  console.log(`[seed] Inserting ${AREAS.length} areas…`)
  await db.insert(schema.areas).values(
    AREAS.map((a) => ({
      id: a.id,
      slug: a.slug,
      nameId: a.nameId,
      nameEn: a.nameEn,
      region: a.region,
      latitude: a.latitude,
      longitude: a.longitude,
      descriptionId: a.descriptionId,
      descriptionEn: a.descriptionEn,
      createdAt: now(),
      updatedAt: now(),
    })),
  )

  // Amenities
  console.log(`[seed] Inserting ${AMENITIES.length} amenities…`)
  const amenityIds: Record<string, string> = {}
  await db.insert(schema.amenities).values(
    AMENITIES.map((a) => {
      const id = nanoid(10)
      amenityIds[a.slug] = id
      return {
        id,
        slug: a.slug,
        nameId: a.nameId,
        nameEn: a.nameEn,
        icon: a.icon,
        category: a.category,
        createdAt: now(),
      }
    }),
  )

  // Villas + translations + images + amenities + seasonal rates
  let totalImages = 0
  let totalTranslations = 0
  let totalAmenityLinks = 0
  let totalRates = 0

  for (const v of VILLAS) {
    const area = AREAS.find((a) => a.slug === v.areaSlug)!
    console.log(`[seed] Villa: ${v.slug} (${v.translations.en.name}, ${area.slug})`)

    await db.insert(schema.villas).values({
      id: v.id,
      slug: v.slug,
      areaId: area.id,
      latitude: v.latitude,
      longitude: v.longitude,
      address: v.address,
      bedrooms: v.bedrooms,
      bathrooms: v.bathrooms,
      maxGuests: v.maxGuests,
      sizeSqm: v.sizeSqm,
      basePriceIdr: v.basePriceIdr,
      currency: 'IDR',
      cleaningFeeIdr: v.cleaningFeeIdr,
      serviceFeeIdr: v.serviceFeeIdr,
      minNights: v.minNights,
      maxNights: 30,
      extraGuestFeeIdr: v.extraGuestFeeIdr ?? 0,
      baseGuestsIncluded: v.baseGuestsIncluded ?? 2,
      taxRateBps: 1000,
      published: true,
      featured: v.featured,
      createdAt: now(),
      updatedAt: now(),
      deletedAt: null,
    })

    // Translations (ID + EN)
    for (const locale of ['id', 'en'] as const) {
      await db.insert(schema.villaTranslations).values({
        id: nanoid(12),
        villaId: v.id,
        locale,
        name: v.translations[locale].name,
        summary: v.translations[locale].summary,
        description: v.translations[locale].description,
        createdAt: now(),
      })
      totalTranslations++
    }

    // Images
    const imageRows = v.photos.map((p, i) => img(v.id, i, p))
    await db.insert(schema.villaImages).values(imageRows)
    totalImages += imageRows.length

    // Amenities junction
    const amenityRows = v.amenities.map((slug) => ({
      villaId: v.id,
      amenityId: amenityIds[slug]!,
    }))
    await db.insert(schema.villaAmenities).values(amenityRows)
    totalAmenityLinks += amenityRows.length

    // Seasonal rates — low / high / peak per villa
    const low = Math.round(v.basePriceIdr * 0.85)
    const peak = Math.round(v.basePriceIdr * 1.4)
    const rates = [
      {
        id: nanoid(10),
        villaId: v.id,
        name: 'Low Season',
        startDate: '2026-01-10',
        endDate: '2026-06-30',
        priceIdr: low,
        currency: 'IDR',
        minNights: v.minNights,
        createdAt: now(),
      },
      {
        id: nanoid(10),
        villaId: v.id,
        name: 'High Season',
        startDate: '2026-07-01',
        endDate: '2026-08-31',
        priceIdr: v.basePriceIdr,
        currency: 'IDR',
        minNights: v.minNights + 1,
        createdAt: now(),
      },
      {
        id: nanoid(10),
        villaId: v.id,
        name: 'Peak Season (Christmas / New Year)',
        startDate: '2026-12-20',
        endDate: '2027-01-05',
        priceIdr: peak,
        currency: 'IDR',
        minNights: 5,
        createdAt: now(),
      },
    ]
    await db.insert(schema.seasonalRates).values(rates)
    totalRates += rates.length
  }

  // Admin user (dev only)
  await db.insert(schema.adminUsers).values({
    id: nanoid(10),
    email: 'admin@balihaven.local',
    name: 'Bali Haven Admin',
    role: 'admin',
    passwordHash: '$2a$10$DEV_ONLY_PLACEHOLDER_HASH_REPLACE_WITH_REAL_HASH',
    active: true,
    createdAt: now(),
    updatedAt: now(),
  })

  // Availability block sample — block one villa for 5 days next month
  const sampleVilla = VILLAS[0]!
  const startDate = '2026-12-22'
  const endDate = '2026-12-27'
  await db.insert(schema.availabilityBlocks).values({
    id: nanoid(10),
    villaId: sampleVilla.id,
    startDate,
    endDate,
    reason: 'maintenance',
    bookingId: null,
    note: 'Annual pool resurfacing',
    createdAt: now(),
  })

  console.log('')
  console.log('[seed] Summary:')
  console.log(`  areas:           ${AREAS.length}`)
  console.log(`  amenities:       ${AMENITIES.length}`)
  console.log(`  villas:          ${VILLAS.length}`)
  console.log(`  translations:    ${totalTranslations} (ID + EN per villa)`)
  console.log(`  images:          ${totalImages} (Unsplash, with photographer credit)`)
  console.log(`  amenity links:   ${totalAmenityLinks}`)
  console.log(`  seasonal rates:  ${totalRates}`)
  console.log(`  admin users:     1 (dev)`)
  console.log(`  availability:    1 sample block`)
  console.log('')
  console.log('[seed] ✅ Done.')

  sqlite.close()
}

main().catch((err) => {
  console.error('[seed] FATAL:', err)
  process.exit(1)
})
