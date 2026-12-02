/**
 * useVillasListing — composable for /villas page.
 * Syncs filter state with URL query params and fetches data via $fetch.
 */
import { z } from 'zod'

export interface VillaFilters {
  area?: string
  bedroomsMin?: number
  bedroomsMax?: number
  guestsMin?: number
  priceMinIdr?: number
  priceMaxIdr?: number
  amenities: string[]
  availableFrom?: string
  availableTo?: string
  featuredOnly?: boolean
  sort: 'featured' | 'price_asc' | 'price_desc' | 'bedrooms_desc' | 'newest'
  page: number
  pageSize: number
}

export const DEFAULT_FILTERS: VillaFilters = {
  amenities: [],
  sort: 'featured',
  page: 1,
  pageSize: 12,
}

const AMENITY_SEPARATOR = ','

export function useVillasListing() {
  const route = useRoute()
  const router = useRouter()
  const { locale } = useI18n()

  // ---- Build reactive filters from URL ----
  const filters = reactive<VillaFilters>({
    ...DEFAULT_FILTERS,
    area: (route.query.area as string) || undefined,
    bedroomsMin: route.query.bedroomsMin ? Number(route.query.bedroomsMin) : undefined,
    bedroomsMax: route.query.bedroomsMax ? Number(route.query.bedroomsMax) : undefined,
    guestsMin: route.query.guestsMin ? Number(route.query.guestsMin) : undefined,
    priceMinIdr: route.query.priceMinIdr ? Number(route.query.priceMinIdr) : undefined,
    priceMaxIdr: route.query.priceMaxIdr ? Number(route.query.priceMaxIdr) : undefined,
    amenities: route.query.amenities
      ? String(route.query.amenities).split(AMENITY_SEPARATOR).filter(Boolean)
      : [],
    availableFrom: (route.query.availableFrom as string) || undefined,
    availableTo: (route.query.availableTo as string) || undefined,
    featuredOnly: route.query.featuredOnly === 'true' ? true : undefined,
    sort: (route.query.sort as VillaFilters['sort']) || 'featured',
    page: route.query.page ? Math.max(1, Number(route.query.page)) : 1,
    pageSize: 12,
  })

  // ---- Sync URL when filters change ----
  watch(
    filters,
    (newFilters) => {
      const query: Record<string, string | undefined> = {}
      if (newFilters.area) query.area = newFilters.area
      if (newFilters.bedroomsMin !== undefined) query.bedroomsMin = String(newFilters.bedroomsMin)
      if (newFilters.bedroomsMax !== undefined) query.bedroomsMax = String(newFilters.bedroomsMax)
      if (newFilters.guestsMin !== undefined) query.guestsMin = String(newFilters.guestsMin)
      if (newFilters.priceMinIdr !== undefined) query.priceMinIdr = String(newFilters.priceMinIdr)
      if (newFilters.priceMaxIdr !== undefined) query.priceMaxIdr = String(newFilters.priceMaxIdr)
      if (newFilters.amenities.length > 0) query.amenities = newFilters.amenities.join(AMENITY_SEPARATOR)
      if (newFilters.availableFrom) query.availableFrom = newFilters.availableFrom
      if (newFilters.availableTo) query.availableTo = newFilters.availableTo
      if (newFilters.featuredOnly) query.featuredOnly = 'true'
      if (newFilters.sort && newFilters.sort !== 'featured') query.sort = newFilters.sort
      if (newFilters.page > 1) query.page = String(newFilters.page)

      router.replace({ query })
    },
    { deep: true },
  )

  // ---- Fetch villas whenever filters change ----
  const queryParams = computed(() => ({
    locale: locale.value,
    area: filters.area,
    bedroomsMin: filters.bedroomsMin,
    bedroomsMax: filters.bedroomsMax,
    guestsMin: filters.guestsMin,
    priceMinIdr: filters.priceMinIdr,
    priceMaxIdr: filters.priceMaxIdr,
    amenities: filters.amenities.length > 0 ? filters.amenities.join(AMENITY_SEPARATOR) : undefined,
    availableFrom: filters.availableFrom,
    availableTo: filters.availableTo,
    featuredOnly: filters.featuredOnly ? 'true' : undefined,
    sort: filters.sort,
    page: filters.page,
    pageSize: filters.pageSize,
  }))

  const { data, pending, error, refresh } = useFetch('/api/villas', {
    query: queryParams,
    transform: (res: { ok: boolean; data: any }) => res.data,
    default: () => ({ items: [], total: 0, page: 1, pageSize: 12 }),
  })

  // ---- Helpers ----
  function resetPage() {
    filters.page = 1
  }

  function resetAll() {
    Object.assign(filters, {
      ...DEFAULT_FILTERS,
      amenities: [],
    })
  }

  function toggleAmenity(slug: string) {
    const idx = filters.amenities.indexOf(slug)
    if (idx === -1) {
      filters.amenities.push(slug)
    } else {
      filters.amenities.splice(idx, 1)
    }
    resetPage()
  }

  const totalPages = computed(() =>
    data.value ? Math.ceil(data.value.total / filters.pageSize) : 0,
  )

  const activeFilterCount = computed(() => {
    let n = 0
    if (filters.area) n++
    if (filters.bedroomsMin !== undefined || filters.bedroomsMax !== undefined) n++
    if (filters.guestsMin !== undefined) n++
    if (filters.priceMinIdr !== undefined || filters.priceMaxIdr !== undefined) n++
    if (filters.amenities.length > 0) n++
    if (filters.availableFrom && filters.availableTo) n++
    if (filters.featuredOnly) n++
    return n
  })

  return {
    filters,
    data,
    pending,
    error,
    refresh,
    resetPage,
    resetAll,
    toggleAmenity,
    totalPages,
    activeFilterCount,
  }
}
