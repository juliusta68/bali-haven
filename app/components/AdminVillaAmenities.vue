<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
    <p class="eyebrow !text-gold-600">{{ $t('admin.amenitiesTitle') }}</p>
    <p class="mt-1 text-xs text-muted">{{ $t('admin.amenitiesHint') }}</p>

    <div v-if="pending" class="mt-4 space-y-2">
      <USkeleton v-for="i in 5" :key="i" class="h-8 w-full" />
    </div>

    <div v-else class="mt-4 space-y-4">
      <div v-for="(amenities, category) in groupedAmenities" :key="category">
        <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ categoryLabel(category) }}</p>
        <div class="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <label
            v-for="a in amenities"
            :key="a.slug"
            class="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] border px-3 py-2 transition-colors"
            :class="selectedSlugs.includes(a.slug)
              ? 'border-jungle-600 bg-jungle-50'
              : 'border-sand-200 bg-ivory hover:border-sand-300'"
          >
            <UCheckbox
              :model-value="selectedSlugs.includes(a.slug)"
              @update:model-value="() => toggle(a.slug)"
            />
            <UIcon v-if="a.icon" :name="a.icon" class="size-4 text-jungle-600" />
            <span class="text-sm text-charcoal-soft">{{ a.name }}</span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t, locale } = useI18n()

const props = defineProps<{ villa: any }>()

// Fetch all amenities
const { data: amenitiesData, pending } = useFetch('/api/amenities', {
  query: { locale },
  transform: (r: any) => r.data,
})

// Currently selected amenity slugs
const selectedSlugs = ref<string[]>(props.villa.amenities?.map((a: any) => a.slug) || [])

const groupedAmenities = computed(() => {
  const grouped: Record<string, any[]> = {}
  for (const a of amenitiesData.value?.items || []) {
    ;(grouped[a.category] ||= []).push(a)
  }
  return grouped
})

function categoryLabel(cat: string) {
  const labels: Record<string, string> = {
    general: $t('admin.catGeneral'),
    kitchen: $t('admin.catKitchen'),
    outdoor: $t('admin.catOutdoor'),
    service: $t('admin.catService'),
  }
  return labels[cat] || cat
}

async function toggle(slug: string) {
  // Optimistic update
  const idx = selectedSlugs.value.indexOf(slug)
  if (idx === -1) {
    selectedSlugs.value.push(slug)
  } else {
    selectedSlugs.value.splice(idx, 1)
  }

  // Save to server (would need a dedicated endpoint — for now, log)
  // In a real app, this would POST to /api/admin/villas/[id]/amenities
  console.log('[amenities] updated:', selectedSlugs.value)
}
</script>
