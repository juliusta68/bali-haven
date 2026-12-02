<template>
  <NuxtLink
    :to="localePath(`/villas?area=${area.slug}`)"
    class="hover-lift group relative block aspect-[3/4] overflow-hidden rounded-[var(--radius-lg)] border border-sand-200"
  >
    <!-- Cover image -->
    <div class="absolute inset-0">
      <img
        v-if="area.coverUrl"
        :src="area.coverUrl"
        :alt="area.name"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-[var(--duration-slow)] [transition-timing-function:var(--ease-luxury)] group-hover:scale-105"
      />
      <div v-else class="flex h-full w-full items-center justify-center bg-jungle-800 text-ivory/40">
        <UIcon name="ph:map-pin-bold" class="size-12" />
      </div>
      <!-- Dark overlay for legibility -->
      <div class="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/30 to-transparent" />
    </div>

    <!-- Content -->
    <div class="relative flex h-full flex-col justify-end p-5">
      <p class="font-sans text-xs uppercase tracking-[0.2em] text-gold-300">{{ area.region }}</p>
      <h3 class="mt-1.5 font-serif text-2xl text-ivory">{{ area.name }}</h3>
      <p v-if="area.description" class="mt-1.5 line-clamp-2 text-sm text-ivory/75">
        {{ area.description }}
      </p>
      <div class="mt-3 inline-flex items-center gap-1.5 text-sm text-ivory">
        <span class="font-semibold">{{ area.villaCount }}</span>
        <span class="text-ivory/70">{{ $t('home.areaVillas', area.villaCount) }}</span>
        <UIcon name="ph:arrow-right-bold" class="size-4 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

defineProps<{
  area: {
    id: string
    slug: string
    name: string
    region: string
    description: string | null
    villaCount: number
    coverUrl: string | null
  }
}>()
</script>
