<template>
  <aside
    class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5 lg:sticky lg:top-24"
    data-testid="bh-villafilters"
  >
    <!-- Header -->
    <div class="flex items-center justify-between">
      <p class="font-serif text-lg text-charcoal">{{ $t('filter.title') }}</p>
      <button
        v-if="activeCount > 0"
        class="text-xs font-medium text-jungle-700 hover:text-jungle-500"
        @click="$emit('reset')"
      >
        {{ $t('filter.reset') }} ({{ activeCount }})
      </button>
    </div>

    <!-- Area -->
    <FilterGroup :label="$t('filter.areaLabel')">
      <USelectMenu
        :model-value="filters.area"
        :items="areaOptions"
        :placeholder="$t('search.anyArea')"
        icon="ph:map-pin-bold"
        class="w-full"
        @update:model-value="(v: any) => update('area', v)"
      />
    </FilterGroup>

    <!-- Price range -->
    <FilterGroup :label="$t('filter.priceLabel')">
      <div class="flex items-center gap-2">
        <UInput
          :model-value="filters.priceMinIdr"
          type="number"
          :placeholder="$t('filter.priceMin')"
          class="w-full"
          @update:model-value="(v: any) => update('priceMinIdr', v ? Number(v) : undefined)"
        />
        <span class="text-muted">—</span>
        <UInput
          :model-value="filters.priceMaxIdr"
          type="number"
          :placeholder="$t('filter.priceMax')"
          class="w-full"
          @update:model-value="(v: any) => update('priceMaxIdr', v ? Number(v) : undefined)"
        />
      </div>
      <p class="mt-1.5 text-xs text-muted">{{ $t('filter.priceUnit') }}</p>
    </FilterGroup>

    <!-- Bedrooms -->
    <FilterGroup :label="$t('filter.bedroomsLabel')">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="n in [1, 2, 3, 4, 5]"
          :key="n"
          type="button"
          class="min-h-11 rounded-[var(--radius-md)] border px-3 text-sm transition-colors"
          :class="filters.bedroomsMin === n
            ? 'border-jungle-700 bg-jungle-700 text-ivory'
            : 'border-sand-200 bg-transparent text-charcoal hover:border-jungle-500'"
          @click="update('bedroomsMin', filters.bedroomsMin === n ? undefined : n)"
        >
          {{ n }}{{ n === 5 ? '+' : '' }}
        </button>
      </div>
    </FilterGroup>

    <!-- Guests -->
    <FilterGroup :label="$t('filter.guestsLabel')">
      <USelectMenu
        :model-value="filters.guestsMin ? String(filters.guestsMin) : undefined"
        :items="guestOptions"
        :placeholder="$t('search.anyArea')"
        icon="ph:users-bold"
        class="w-full"
        @update:model-value="(v: any) => update('guestsMin', v ? Number(v) : undefined)"
      />
    </FilterGroup>

    <!-- Amenities -->
    <FilterGroup :label="$t('filter.amenitiesLabel')">
      <div class="space-y-2">
        <label
          v-for="amenity in amenities"
          :key="amenity.slug"
          class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2 py-1.5 hover:bg-ivory-deep"
        >
          <UCheckbox
            :model-value="filters.amenities.includes(amenity.slug)"
            :ui="{ base: 'text-jungle-700' }"
            @update:model-value="() => $emit('toggleAmenity', amenity.slug)"
          />
          <UIcon v-if="amenity.icon" :name="amenity.icon" class="size-4 text-jungle-600" />
          <span class="text-sm text-charcoal-soft">{{ amenity.name }}</span>
        </label>
      </div>
    </FilterGroup>

    <!-- Date range -->
    <FilterGroup :label="$t('filter.datesLabel')">
      <div class="space-y-2">
        <UInput
          :model-value="filters.availableFrom"
          type="date"
          :placeholder="$t('search.checkInLabel')"
          icon="ph:calendar-blank-bold"
          class="w-full"
          @update:model-value="(v: any) => update('availableFrom', v)"
        />
        <UInput
          :model-value="filters.availableTo"
          type="date"
          :placeholder="$t('search.checkOutLabel')"
          icon="ph:calendar-x-bold"
          class="w-full"
          :min="filters.availableFrom"
          @update:model-value="(v: any) => update('availableTo', v)"
        />
      </div>
    </FilterGroup>
  </aside>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

interface FilterState {
  area?: string
  bedroomsMin?: number
  guestsMin?: number
  priceMinIdr?: number
  priceMaxIdr?: number
  amenities: string[]
  availableFrom?: string
  availableTo?: string
}

const props = defineProps<{
  filters: FilterState
  amenities: Array<{ slug: string; name: string; icon: string | null; category: string }>
  areas: Array<{ slug: string; name: string }>
  activeCount: number
}>()

const emit = defineEmits<{
  update: [key: string, value: any]
  toggleAmenity: [slug: string]
  reset: []
}>()

function update(key: string, value: any) {
  emit('update', key, value)
}

const areaOptions = computed(() => [
  { label: $t('search.anyArea'), value: '' },
  ...props.areas.map((a) => ({ label: a.name, value: a.slug })),
])

const guestOptions = computed(() => [
  { label: $t('search.anyArea'), value: '' },
  { label: $t('search.guests1'), value: '1' },
  { label: $t('search.guests2'), value: '2' },
  { label: $t('search.guests4'), value: '4' },
  { label: $t('search.guests6'), value: '6' },
  { label: $t('search.guests8'), value: '8' },
  { label: $t('search.guests10plus'), value: '10' },
])
</script>

<style scoped>
/* Sub-section with eyebrow label */
:deep(.filter-group + .filter-group) {
  margin-top: 1.25rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-sand-200);
}
</style>
