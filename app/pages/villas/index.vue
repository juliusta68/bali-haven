<template>
  <div class="container-editorial py-12 lg:py-16">
    <!-- Page header -->
    <BhSectionHeading
      :eyebrow="$t('nav.villas')"
      :title="$t('home.ctaBrowse')"
      :description="$t('home.heroSubtitle')"
      :divider="false"
    />

    <!-- Mobile: filter toggle -->
    <div class="mb-6 flex items-center justify-between gap-4 lg:hidden">
      <UButton
        color="neutral"
        variant="outline"
        size="md"
        :label="$t('filter.title')"
        icon="ph:funnel-bold"
        @click="showFilters = !showFilters"
      >
        <template v-if="activeFilterCount > 0">
          <UBadge color="gold" variant="solid" :label="String(activeFilterCount)" class="ml-1 !min-h-5" />
        </template>
      </UButton>

      <!-- Sort dropdown -->
      <SortSelect v-model="filters.sort" @change="resetPage" />
    </div>

    <!-- Layout: sidebar + content -->
    <div class="grid gap-8 lg:grid-cols-[280px_1fr]">
      <!-- Sidebar (desktop sticky / mobile drawer) -->
      <div :class="showFilters ? 'block' : 'hidden lg:block'">
        <BhVillaFilters
          :filters="filters"
          :amenities="amenities"
          :areas="areaOptions"
          :active-count="activeFilterCount"
          @update="onFilterUpdate"
          @toggle-amenity="toggleAmenity"
          @reset="resetAll"
        />
      </div>

      <!-- Content -->
      <div>
        <!-- Toolbar (desktop) -->
        <div class="mb-6 hidden items-center justify-between border-b border-sand-200 pb-4 lg:flex">
          <p class="text-sm text-muted">
            {{ $t('filter.resultsCount', { count: data?.total ?? 0 }) }}
          </p>
          <SortSelect v-model="filters.sort" @change="resetPage" />
        </div>

        <!-- Grid -->
        <BhVillaGrid
          :villas="data?.items || []"
          :pending="pending"
          :error="error"
          :skeleton-count="6"
          @retry="refresh()"
        >
          <template #emptyAction>
            <UButton
              color="primary"
              variant="solid"
              size="md"
              :label="$t('filter.clearAll')"
              icon="ph:arrow-counter-clockwise-bold"
              class="mt-6"
              @click="resetAll"
            />
          </template>
        </BhVillaGrid>

        <!-- Pagination -->
        <nav
          v-if="totalPages > 1"
          class="mt-10 flex items-center justify-center gap-2"
          aria-label="Pagination"
        >
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            :label="$t('pagination.prev')"
            icon="ph:caret-left-bold"
            :disabled="filters.page <= 1"
            class="!min-h-11"
            @click="goToPage(filters.page - 1)"
          />
          <button
            v-for="p in pageNumbers"
            :key="p"
            type="button"
            class="icon-only rounded-[var(--radius-sm)] text-sm font-medium"
            :class="p === filters.page
              ? 'bg-jungle-700 text-ivory'
              : 'text-charcoal-soft hover:bg-ivory-deep'"
            :aria-label="$t('pagination.page', { n: p })"
            :aria-current="p === filters.page ? 'page' : undefined"
            @click="goToPage(p)"
          >
            {{ p }}
          </button>
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            :label="$t('pagination.next')"
            icon="ph:caret-right-bold"
            trailing
            :disabled="filters.page >= totalPages"
            class="!min-h-11"
            @click="goToPage(filters.page + 1)"
          />
        </nav>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()
const { locale } = useI18n()

const showFilters = ref(false)

// ---- Listing composable (URL-synced) ----
const {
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
} = useVillasListing()

// ---- Amenities for filter sidebar ----
const { data: amenitiesData } = useFetch('/api/amenities', {
  query: { locale },
  transform: (res: any) => res.data,
  default: () => ({ items: [], grouped: {} }),
})
const amenities = computed(() => amenitiesData.value?.items || [])

// ---- Areas for filter sidebar ----
const { data: areasData } = useFetch('/api/areas', {
  query: { locale },
  transform: (res: any) => res.data,
  default: () => [],
})
const areaOptions = computed(() =>
  (areasData.value || []).map((a: any) => ({ slug: a.slug, name: a.name })),
)

// ---- Handlers ----
function onFilterUpdate(key: string, value: any) {
  ;(filters as any)[key] = value
  resetPage()
}

function goToPage(p: number) {
  if (p < 1 || p > totalPages.value) return
  filters.page = p
  // Scroll to top on page change
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

const pageNumbers = computed(() => {
  const total = totalPages.value
  const current = filters.page
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', total]
  if (current >= total - 3) return [1, '…', total - 4, total - 3, total - 2, total - 1, total]
  return [1, '…', current - 1, current, current + 1, '…', total]
})

// SEO
useSeoMeta({
  title: () => `${$t('nav.villas')} — ${$t('app.name')}`,
  description: () => $t('home.heroSubtitle'),
})
</script>
