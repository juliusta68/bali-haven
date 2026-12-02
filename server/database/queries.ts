/**
 * Bali Haven — query utilities for D1.
 *
 * All functions take a Drizzle `db` instance (created via `createDb`/`useDb`)
 * and return plain data shapes suitable for the API layer. Filters and inputs
 * are validated with Zod at the route layer, not here.
 *
 * Critical queries:
 *   - listVillas(filters)         → filtered, paginated listing
 *   - getVillaBySlug(slug, locale) → single villa detail with relations
 *   - checkAvailability(villaId, range) → boolean + conflicting blocks
 *   - getVillaPricing(villaId, range)   → per-night breakdown (seasonal rates)
 */

import { and, eq, gte, lte, lt, gt, asc, desc, sql, not, isNull, inArray } from 'drizzle-orm'
import type { Database } from './client'
import {
  villas,
  villaTranslations,
  villaImages,
  villaAmenities,
  amenities,
  areas,
  seasonalRates,
  availabilityBlocks,
} from './schema'

// =========================================================================
// Types
// =========================================================================
export type Locale = 'id' | 'en'

export type VillaSortOption = 'featured' | 'price_asc' | 'price_desc' | 'bedrooms_desc' | 'newest'

export interface VillaListFilters {
  locale: Locale
  areaSlug?: string
  bedroomsMin?: number
  bedroomsMax?: number
  guestsMin?: number
  priceMinIdr?: number
  priceMaxIdr?: number
  /** Amenity slugs — villa must have ALL of them */
  amenities?: string[]
  /** When provided, only return villas available for this whole date range */
  availableFrom?: string // YYYY-MM-DD (Bali tz)
  availableTo?: string // YYYY-MM-DD exclusive — checkout day
  featuredOnly?: boolean
  search?: string
  sort?: VillaSortOption
  /** Pagination */
  page?: number
  pageSize?: number
}

export interface VillaListItem {
  id: string
  slug: string
  name: string
  summary: string | null
  areaSlug: string
  areaName: string
  bedrooms: number
  bathrooms: number
  maxGuests: number
  basePriceIdr: number
  currency: string
  featured: boolean
  coverImage: {
    url: string
    alt: string | null
    photographerName: string | null
    photographerUrl: string | null
  } | null
}

export interface VillaDetail {
  id: string
  slug: string
  name: string
  summary: string | null
  description: string | null
  areaSlug: string
  areaName: string
  latitude: number | null
  longitude: number | null
  address: string | null
  bedrooms: number
  bathrooms: number
  maxGuests: number
  sizeSqm: number | null
  basePriceIdr: number
  cleaningFeeIdr: number
  serviceFeeIdr: number
  currency: string
  minNights: number
  maxNights: number
  featured: boolean
  images: Array<{
    id: string
    url: string
    alt: string | null
    photographerName: string | null
    photographerUrl: string | null
    isCover: boolean
    position: number
  }>
  amenities: Array<{
    slug: string
    name: string
    icon: string | null
    category: string
  }>
  seasonalRates: Array<{
    name: string
    startDate: string
    endDate: string
    priceIdr: number
    minNights: number | null
  }>
}

export interface AvailabilityResult {
  available: boolean
  conflicts: Array<{
    id: string
    startDate: string
    endDate: string
    reason: string
    note: string | null
  }>
}

export interface PricingResult {
  villaId: string
  checkIn: string
  checkOut: string
  nights: number
  perNight: Array<{ date: string; priceIdr: number; rateName: string }>
  subtotalIdr: number
  cleaningFeeIdr: number
  serviceFeeIdr: number
  totalIdr: number
  currency: string
  minNightsMet: boolean
}

// =========================================================================
// 1. listVillas — filtered, paginated listing
// =========================================================================
export async function listVillas(
  db: Database,
  filters: VillaListFilters,
): Promise<{ items: VillaListItem[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, filters.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 12))
  const offset = (page - 1) * pageSize

  // Build WHERE conditions
  const conds = [
    eq(villas.published, true),
    isNull(villas.deletedAt),
  ]

  if (filters.featuredOnly) {
    conds.push(eq(villas.featured, true))
  }
  if (filters.bedroomsMin !== undefined) {
    conds.push(gte(villas.bedrooms, filters.bedroomsMin))
  }
  if (filters.guestsMin !== undefined) {
    conds.push(gte(villas.maxGuests, filters.guestsMin))
  }
  if (filters.priceMinIdr !== undefined) {
    conds.push(gte(villas.basePriceIdr, filters.priceMinIdr))
  }
  if (filters.priceMaxIdr !== undefined) {
    conds.push(lte(villas.basePriceIdr, filters.priceMaxIdr))
  }

  // Area filter via join → we'll resolve areaId first
  let areaFilterIds: string[] | null = null
  if (filters.areaSlug) {
    const areaRows = await db
      .select({ id: areas.id })
      .from(areas)
      .where(eq(areas.slug, filters.areaSlug))
      .all()
    if (areaRows.length === 0) {
      return { items: [], total: 0, page, pageSize }
    }
    areaFilterIds = areaRows.map((r) => r.id)
    if (areaFilterIds.length === 1) {
      conds.push(eq(villas.areaId, areaFilterIds[0]!))
    }
  }

  // Amenity filter — villa must have ALL selected amenities
  if (filters.amenities && filters.amenities.length > 0) {
    const matchingVillaIds = await db
      .select({ villaId: villaAmenities.villaId })
      .from(villaAmenities)
      .innerJoin(amenities, eq(villaAmenities.amenityId, amenities.id))
      .where(inArray(amenities.slug, filters.amenities))
      .groupBy(villaAmenities.villaId)
      .having(sql`count(distinct ${villaAmenities.amenityId}) >= ${filters.amenities.length}`)
      .all()
    const matchSet = matchingVillaIds.map((r) => r.villaId)
    if (matchSet.length === 0) {
      return { items: [], total: 0, page, pageSize }
    }
    conds.push(inArray(villas.id, matchSet))
  }

  // Availability filter — exclude villas that have any overlapping block
  if (filters.availableFrom && filters.availableTo) {
    // Conflict condition: existing.start < requested.checkOut AND existing.end > requested.checkIn
    const conflicts = await db
      .select({ villaId: availabilityBlocks.villaId })
      .from(availabilityBlocks)
      .where(
        and(
          lt(availabilityBlocks.startDate, filters.availableTo),
          gt(availabilityBlocks.endDate, filters.availableFrom),
        ),
      )
      .all()
    const conflictSet = Array.from(new Set(conflicts.map((c) => c.villaId)))
    if (conflictSet.length > 0) {
      conds.push(not(inArray(villas.id, conflictSet)))
    }
  }

  // Determine sort columns from filter.sort (default: featured)
  const sortOption = filters.sort ?? 'featured'
  const orderClauses = {
    featured: [desc(villas.featured), desc(villas.basePriceIdr)],
    price_asc: [asc(villas.basePriceIdr)],
    price_desc: [desc(villas.basePriceIdr)],
    bedrooms_desc: [desc(villas.bedrooms), desc(villas.basePriceIdr)],
    newest: [desc(villas.createdAt)],
  }[sortOption]

  // Build base query with area join
  const baseQuery = db
    .select({
      id: villas.id,
      slug: villas.slug,
      bedrooms: villas.bedrooms,
      bathrooms: villas.bathrooms,
      maxGuests: villas.maxGuests,
      basePriceIdr: villas.basePriceIdr,
      currency: villas.currency,
      featured: villas.featured,
      createdAt: villas.createdAt,
      areaId: villas.areaId,
      areaSlug: areas.slug,
      areaNameId: areas.nameId,
      areaNameEn: areas.nameEn,
      translationName: villaTranslations.name,
      translationSummary: villaTranslations.summary,
    })
    .from(villas)
    .innerJoin(areas, eq(villas.areaId, areas.id))
    .innerJoin(
      villaTranslations,
      and(
        eq(villaTranslations.villaId, villas.id),
        eq(villaTranslations.locale, filters.locale),
      ),
    )
    .where(and(...conds))

  // Apply sort
  const rows = await baseQuery
    .orderBy(...orderClauses)
    .limit(pageSize)
    .offset(offset)
    .all()

  const totalRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(villas)
    .innerJoin(areas, eq(villas.areaId, areas.id))
    .innerJoin(
      villaTranslations,
      and(
        eq(villaTranslations.villaId, villas.id),
        eq(villaTranslations.locale, filters.locale),
      ),
    )
    .where(and(...conds))
    .get()

  // Fetch cover images for the page
  const villaIds = rows.map((r) => r.id)
  const covers =
    villaIds.length === 0
      ? []
      : await db
          .select()
          .from(villaImages)
          .where(
            and(
              sql`${villaImages.villaId} IN (${sql.join(villaIds.map((id) => sql`${id}`), sql`,`)})`,
              eq(villaImages.isCover, true),
            ),
          )
          .all()

  const coverByVilla = new Map(covers.map((c) => [c.villaId, c]))

  const items: VillaListItem[] = rows.map((r) => {
    const cover = coverByVilla.get(r.id)
    const areaName = filters.locale === 'en' ? r.areaNameEn : r.areaNameId
    return {
      id: r.id,
      slug: r.slug,
      name: r.translationName,
      summary: r.translationSummary,
      areaSlug: r.areaSlug,
      areaName,
      bedrooms: r.bedrooms,
      bathrooms: r.bathrooms,
      maxGuests: r.maxGuests,
      basePriceIdr: r.basePriceIdr,
      currency: r.currency,
      featured: r.featured,
      coverImage: cover
        ? {
            url: cover.url,
            alt: filters.locale === 'en' ? cover.altEn : cover.altId,
            photographerName: cover.photographerName,
            photographerUrl: cover.photographerUrl,
          }
        : null,
    }
  })

  return {
    items,
    total: totalRow?.count ?? 0,
    page,
    pageSize,
  }
}

// =========================================================================
// 2. getVillaBySlug — single villa detail with relations
// =========================================================================
export async function getVillaBySlug(
  db: Database,
  slug: string,
  locale: Locale,
): Promise<VillaDetail | null> {
  const villa = await db
    .select()
    .from(villas)
    .where(and(eq(villas.slug, slug), eq(villas.published, true), isNull(villas.deletedAt)))
    .get()
  if (!villa) return null

  const [area, translation] = await Promise.all([
    db.select().from(areas).where(eq(areas.id, villa.areaId)).get(),
    db
      .select()
      .from(villaTranslations)
      .where(
        and(
          eq(villaTranslations.villaId, villa.id),
          eq(villaTranslations.locale, locale),
        ),
      )
      .get(),
  ])
  if (!area || !translation) return null

  const [imageRows, amenityRows, rateRows] = await Promise.all([
    db
      .select()
      .from(villaImages)
      .where(eq(villaImages.villaId, villa.id))
      .orderBy(asc(villaImages.position))
      .all(),
    db
      .select({
        slug: amenities.slug,
        name: locale === 'en' ? amenities.nameEn : amenities.nameId,
        icon: amenities.icon,
        category: amenities.category,
      })
      .from(villaAmenities)
      .innerJoin(amenities, eq(villaAmenities.amenityId, amenities.id))
      .where(eq(villaAmenities.villaId, villa.id))
      .all(),
    db
      .select()
      .from(seasonalRates)
      .where(eq(seasonalRates.villaId, villa.id))
      .orderBy(asc(seasonalRates.startDate))
      .all(),
  ])

  return {
    id: villa.id,
    slug: villa.slug,
    name: translation.name,
    summary: translation.summary,
    description: translation.description,
    areaSlug: area.slug,
    areaName: locale === 'en' ? area.nameEn : area.nameId,
    latitude: villa.latitude,
    longitude: villa.longitude,
    address: villa.address,
    bedrooms: villa.bedrooms,
    bathrooms: villa.bathrooms,
    maxGuests: villa.maxGuests,
    sizeSqm: villa.sizeSqm,
    basePriceIdr: villa.basePriceIdr,
    cleaningFeeIdr: villa.cleaningFeeIdr,
    serviceFeeIdr: villa.serviceFeeIdr,
    currency: villa.currency,
    minNights: villa.minNights,
    maxNights: villa.maxNights,
    featured: villa.featured,
    images: imageRows.map((i) => ({
      id: i.id,
      url: i.url,
      alt: locale === 'en' ? i.altEn : i.altId,
      photographerName: i.photographerName,
      photographerUrl: i.photographerUrl,
      isCover: i.isCover,
      position: i.position,
    })),
    amenities: amenityRows,
    seasonalRates: rateRows.map((r) => ({
      name: r.name,
      startDate: r.startDate,
      endDate: r.endDate,
      priceIdr: r.priceIdr,
      minNights: r.minNights,
    })),
  }
}

// =========================================================================
// 3. checkAvailability — is the villa free for [checkIn, checkOut)?
// =========================================================================
export async function checkAvailability(
  db: Database,
  villaId: string,
  checkIn: string,
  checkOut: string,
): Promise<AvailabilityResult> {
  // Conflict condition: existing.start < requested.checkOut AND existing.end > requested.checkIn
  const conflicts = await db
    .select({
      id: availabilityBlocks.id,
      startDate: availabilityBlocks.startDate,
      endDate: availabilityBlocks.endDate,
      reason: availabilityBlocks.reason,
      note: availabilityBlocks.note,
    })
    .from(availabilityBlocks)
    .where(
      and(
        eq(availabilityBlocks.villaId, villaId),
        lt(availabilityBlocks.startDate, checkOut),
        gt(availabilityBlocks.endDate, checkIn),
      ),
    )
    .all()

  return {
    available: conflicts.length === 0,
    conflicts,
  }
}

// =========================================================================
// 4. getVillaPricing — per-night breakdown across seasonal rates
// =========================================================================
export async function getVillaPricing(
  db: Database,
  villaId: string,
  checkIn: string,
  checkOut: string,
): Promise<PricingResult | null> {
  const villa = await db.select().from(villas).where(eq(villas.id, villaId)).get()
  if (!villa) return null

  // Build the list of nights (each night = the date the guest sleeps there)
  const nights = nightsBetween(checkIn, checkOut)
  if (nights <= 0) return null

  // Fetch all seasonal rates that overlap the stay
  const rateRows = await db
    .select()
    .from(seasonalRates)
    .where(
      and(
        eq(seasonalRates.villaId, villaId),
        lt(seasonalRates.startDate, checkOut),
        gt(seasonalRates.endDate, checkIn),
      ),
    )
    .orderBy(asc(seasonalRates.startDate))
    .all()

  // For each night, find the matching seasonal rate (or fall back to base price)
  const perNight: PricingResult['perNight'] = []
  for (let i = 0; i < nights; i++) {
    const date = addDays(checkIn, i)
    const rate =
      rateRows.find((r) => date >= r.startDate && date < r.endDate) ?? null
    const priceIdr = rate ? rate.priceIdr : villa.basePriceIdr
    const rateName = rate ? rate.name : 'Base rate'
    perNight.push({ date, priceIdr, rateName })
  }

  const subtotalIdr = perNight.reduce((sum, n) => sum + n.priceIdr, 0)
  const totalIdr = subtotalIdr + villa.cleaningFeeIdr + villa.serviceFeeIdr

  // min nights: take the max of villa.minNights and any rate.minNights that applies
  const applicableMinNights = rateRows
    .filter((r) => r.minNights !== null)
    .map((r) => r.minNights as number)
    .concat(villa.minNights)
  const requiredMinNights = Math.max(...applicableMinNights)

  return {
    villaId,
    checkIn,
    checkOut,
    nights,
    perNight,
    subtotalIdr,
    cleaningFeeIdr: villa.cleaningFeeIdr,
    serviceFeeIdr: villa.serviceFeeIdr,
    totalIdr,
    currency: villa.currency,
    minNightsMet: nights >= requiredMinNights,
  }
}

// =========================================================================
// Helpers — date math on YYYY-MM-DD strings (Bali tz, no DST)
// =========================================================================
function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(`${checkIn}T00:00:00Z`)
  const b = Date.parse(`${checkOut}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return 0
  return Math.round((b - a) / (24 * 60 * 60 * 1000))
}

function addDays(date: string, days: number): string {
  const t = Date.parse(`${date}T00:00:00Z`)
  if (Number.isNaN(t)) return date
  return new Date(t + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

// =========================================================================
// 5. getAreasWithCounts — for home area exploration + filter sidebar
// =========================================================================
export interface AreaWithCount {
  id: string
  slug: string
  nameId: string
  nameEn: string
  region: string
  latitude: number | null
  longitude: number | null
  descriptionId: string | null
  descriptionEn: string | null
  villaCount: number
  coverUrl: string | null
}

export async function getAreasWithCounts(db: Database): Promise<AreaWithCount[]> {
  // Count published villas per area
  const counts = await db
    .select({
      areaId: villas.areaId,
      count: sql<number>`count(*)`,
    })
    .from(villas)
    .where(and(eq(villas.published, true), isNull(villas.deletedAt)))
    .groupBy(villas.areaId)
    .all()
  const countMap = new Map(counts.map((c) => [c.areaId, c.count]))

  // Cover image per area — pick first villa's cover
  const allAreas = await db.select().from(areas).orderBy(asc(areas.nameEn)).all()
  const areaIds = allAreas.map((a) => a.id)

  // For each area, get the first published villa's cover
  const firstVillaPerArea = areaIds.length === 0
    ? []
    : await db
        .select({ areaId: villas.areaId, villaId: villas.id })
        .from(villas)
        .where(and(eq(villas.published, true), isNull(villas.deletedAt), inArray(villas.areaId, areaIds)))
        .orderBy(asc(villas.basePriceIdr))
        .all()

  const firstVillaIds = Array.from(new Set(firstVillaPerArea.map((r) => r.villaId)))
  const covers = firstVillaIds.length === 0
    ? []
    : await db
        .select()
        .from(villaImages)
        .where(and(inArray(villaImages.villaId, firstVillaIds), eq(villaImages.isCover, true)))
        .all()

  const coverByVilla = new Map(covers.map((c) => [c.villaId, c.url]))
  const coverByArea = new Map(
    firstVillaPerArea.map((r) => {
      const url = coverByVilla.get(r.villaId) ?? null
      return [r.areaId, url]
    }),
  )

  return allAreas.map((a) => ({
    id: a.id,
    slug: a.slug,
    nameId: a.nameId,
    nameEn: a.nameEn,
    region: a.region,
    latitude: a.latitude,
    longitude: a.longitude,
    descriptionId: a.descriptionId,
    descriptionEn: a.descriptionEn,
    villaCount: countMap.get(a.id) ?? 0,
    coverUrl: coverByArea.get(a.id) ?? null,
  }))
}

// =========================================================================
// 6. getAllAmenities — for filter sidebar
// =========================================================================
export async function getAllAmenities(db: Database, locale: Locale) {
  const rows = await db.select().from(amenities).orderBy(asc(amenities.category), asc(amenities.slug)).all()
  return rows.map((a) => ({
    id: a.id,
    slug: a.slug,
    name: locale === 'en' ? a.nameEn : a.nameId,
    icon: a.icon,
    category: a.category,
  }))
}

// =========================================================================
// 7. getFeaturedVillas — for home page
// =========================================================================
export async function getFeaturedVillas(
  db: Database,
  locale: Locale,
  limit = 4,
): Promise<VillaListItem[]> {
  const result = await listVillas(db, {
    locale,
    featuredOnly: true,
    sort: 'featured',
    page: 1,
    pageSize: limit,
  })
  return result.items
}

// =========================================================================
// 8. getAvailabilityCalendar — month grid with price + availability per day
// =========================================================================
export interface CalendarDay {
  date: string // YYYY-MM-DD
  day: number
  available: boolean
  priceIdr: number
  rateName: string
  isPast: boolean
  isToday: boolean
}

export interface CalendarMonth {
  villaId: string
  month: string // YYYY-MM
  firstDayOfWeek: number // 0=Sun
  daysInMonth: number
  days: CalendarDay[]
}

export async function getAvailabilityCalendar(
  db: Database,
  villaId: string,
  month: string, // YYYY-MM
): Promise<CalendarMonth | null> {
  const villa = await db.select().from(villas).where(eq(villas.id, villaId)).get()
  if (!villa) return null

  const [year, mon] = month.split('-').map(Number)
  if (!year || !mon || mon < 1 || mon > 12) return null

  // Build month range
  const startDate = `${month}-01`
  const lastDay = new Date(Date.UTC(year, mon, 0)).getUTCDate()
  const endDate = `${month}-${String(lastDay).padStart(2, '0')}`

  // Bali today (UTC+8)
  const baliNow = new Date(Date.now() + 8 * 60 * 60 * 1000)
  const baliTodayStr = baliNow.toISOString().slice(0, 10)

  // Fetch availability blocks overlapping this month
  const blocks = await db
    .select()
    .from(availabilityBlocks)
    .where(
      and(
        eq(availabilityBlocks.villaId, villaId),
        lt(availabilityBlocks.startDate, `${endDate}-32`), // overlaps month
        gt(availabilityBlocks.endDate, `${startDate}-00`),
      ),
    )
    .all()

  // Fetch seasonal rates overlapping this month
  const rates = await db
    .select()
    .from(seasonalRates)
    .where(
      and(
        eq(seasonalRates.villaId, villaId),
        lt(seasonalRates.startDate, endDate),
        gt(seasonalRates.endDate, startDate),
      ),
    )
    .all()

  // Build day-by-day
  const days: CalendarDay[] = []
  for (let d = 1; d <= lastDay; d++) {
    const dateStr = `${month}-${String(d).padStart(2, '0')}`
    const isPast = dateStr < baliTodayStr
    const isToday = dateStr === baliTodayStr

    // Check if any availability block covers this day
    const blocked = blocks.some((b) => dateStr >= b.startDate && dateStr < b.endDate)
    // Note: end_date is exclusive for blocks (checkout day is free)

    // Find applicable rate
    const rate = rates.find((r) => dateStr >= r.startDate && dateStr < r.endDate)
    const priceIdr = rate ? rate.priceIdr : villa.basePriceIdr
    const rateName = rate ? rate.name : 'Base rate'

    days.push({
      date: dateStr,
      day: d,
      available: !isPast && !blocked,
      priceIdr,
      rateName,
      isPast,
      isToday,
    })
  }

  // First day of week (0=Sun, 1=Mon, ...)
  const firstDayDate = new Date(Date.UTC(year, mon - 1, 1))
  const firstDayOfWeek = firstDayDate.getUTCDay()

  return {
    villaId,
    month,
    firstDayOfWeek,
    daysInMonth: lastDay,
    days,
  }
}

