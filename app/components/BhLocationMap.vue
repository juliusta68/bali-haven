<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6" data-testid="bh-locationmap">
    <p class="eyebrow !text-gold-600">{{ $t('villa.location') }}</p>
    <p class="mt-2 font-serif text-xl text-charcoal">{{ areaName }}</p>

    <!-- Address -->
    <div v-if="address" class="mt-3 flex items-start gap-3 text-sm">
      <UIcon name="ph:map-pin-bold" class="mt-0.5 size-5 shrink-0 text-jungle-600" />
      <p class="text-muted">{{ address }}</p>
    </div>

    <!-- Static "map" — SVG placeholder (will be replaced by real map API later) -->
    <div
      class="relative mt-4 aspect-[16/9] overflow-hidden rounded-[var(--radius-md)] border border-sand-200"
      :style="{ background: 'linear-gradient(135deg, var(--color-jungle-50), var(--color-jungle-100))' }"
    >
      <!-- Decorative topographic lines -->
      <svg class="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 400 225" preserveAspectRatio="none">
        <path d="M0,120 Q100,80 200,100 T400,90" fill="none" stroke="var(--color-jungle-300)" stroke-width="1.5" />
        <path d="M0,140 Q100,110 200,130 T400,120" fill="none" stroke="var(--color-jungle-300)" stroke-width="1.5" />
        <path d="M0,160 Q100,140 200,160 T400,150" fill="none" stroke="var(--color-jungle-300)" stroke-width="1.5" />
        <path d="M0,180 Q100,170 200,190 T400,180" fill="none" stroke="var(--color-jungle-300)" stroke-width="1.5" />
      </svg>

      <!-- Pin marker -->
      <div
        v-if="latitude && longitude"
        class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"
      >
        <div class="flex flex-col items-center">
          <UIcon name="ph:map-pin-fill" class="size-10 text-jungle-700 drop-shadow-md" />
          <div class="mt-1 rounded-[var(--radius-sm)] bg-ivory-soft px-2 py-0.5 text-[10px] font-medium text-charcoal shadow-sm">
            {{ areaName }}
          </div>
        </div>
      </div>

      <!-- Coordinates overlay -->
      <div v-if="latitude && longitude" class="absolute bottom-2 right-2 rounded-[var(--radius-sm)] bg-charcoal/60 px-2 py-1 font-mono text-[10px] text-ivory">
        {{ latitude.toFixed(4) }}, {{ longitude.toFixed(4) }}
      </div>

      <!-- "Real map coming soon" hint -->
      <p class="absolute bottom-2 left-2 text-[10px] text-jungle-700/60">
        {{ $t('villa.mapStaticHint') }}
      </p>
    </div>

    <!-- Nearby -->
    <div class="mt-4">
      <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.nearbyTitle') }}</p>
      <p class="mt-1 text-sm text-muted">{{ $t('villa.nearbyDescription', { area: areaName }) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

defineProps<{
  areaName: string
  address: string | null
  latitude: number | null
  longitude: number | null
}>()
</script>
