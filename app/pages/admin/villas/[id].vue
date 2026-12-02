<template>
  <div v-if="pending">
    <USkeleton class="h-8 w-64" />
    <USkeleton class="mt-4 h-32 w-full rounded-[var(--radius-lg)]" />
  </div>

  <div v-else-if="error || !villa">
    <BhErrorState :title="$t('error.notFoundTitle')" :description="String(error)" :retry="true" @retry="refresh()" />
  </div>

  <div v-else>
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <UButton color="neutral" variant="ghost" size="sm" icon="ph:arrow-left-bold" :to="localePath('/admin/villas')" class="!min-h-11" />
        <div>
          <h1 class="font-serif text-2xl text-jungle-900">{{ villa.translations.id?.name || villa.slug }}</h1>
          <p class="font-mono text-xs text-muted">{{ villa.id }}</p>
        </div>
      </div>
      <div class="flex gap-2">
        <UBadge :color="villa.published ? 'jungle' : 'gold'" variant="soft" :label="villa.published ? $t('admin.villaStatus.published') : $t('admin.villaStatus.draft')" />
        <UButton size="sm" variant="outline" icon="ph:calendar-bold" :to="localePath(`/admin/villas/${villa.id}/calendar`)" class="!min-h-11">
          {{ $t('admin.calendar') }}
        </UButton>
      </div>
    </div>

    <!-- Tabs -->
    <div class="mt-6 flex gap-1 border-b border-sand-200">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        class="relative -mb-px min-h-11 px-4 py-2.5 text-sm font-medium transition-colors"
        :class="activeTab === tab.key ? 'border-b-2 border-jungle-600 text-jungle-700' : 'text-muted hover:text-charcoal'"
        @click="activeTab = tab.key"
      >
        {{ $t(tab.label) }}
      </button>
    </div>

    <!-- Tab: Content -->
    <div v-if="activeTab === 'content'" class="mt-6 space-y-6">
      <AdminVillaContentForm :villa="villa" @saved="refresh()" />
    </div>

    <!-- Tab: Photos -->
    <div v-if="activeTab === 'photos'" class="mt-6">
      <AdminVillaPhotos :villa="villa" @changed="refresh()" />
    </div>

    <!-- Tab: Amenities -->
    <div v-if="activeTab === 'amenities'" class="mt-6">
      <AdminVillaAmenities :villa="villa" />
    </div>

    <!-- Tab: Pricing -->
    <div v-if="activeTab === 'pricing'" class="mt-6">
      <AdminVillaPricing :villa="villa" @saved="refresh()" />
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const id = computed(() => route.params.id as string)

const { data: villa, pending, error, refresh } = useFetch(() => `/api/admin/villas/${id.value}`, {
  transform: (r: any) => r.data,
})

const activeTab = ref<'content' | 'photos' | 'amenities' | 'pricing'>('content')
const tabs = [
  { key: 'content', label: 'admin.tabContent' },
  { key: 'photos', label: 'admin.tabPhotos' },
  { key: 'amenities', label: 'admin.tabAmenities' },
  { key: 'pricing', label: 'admin.tabPricing' },
] as const

useSeoMeta({ title: () => `Edit Villa — Admin` })
</script>
