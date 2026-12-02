<template>
  <article
    class="hover-lift group cursor-pointer overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft shadow-[var(--shadow-sm)]"
    data-testid="bh-villacard"
    @click="navigate"
  >
    <!-- Image -->
    <div class="relative aspect-[4/3] overflow-hidden bg-sand-100">
      <img
        v-if="villa.coverImage"
        :src="villa.coverImage.url"
        :alt="villa.coverImage.alt || villa.name"
        loading="lazy"
        class="h-full w-full object-cover transition-transform duration-[var(--duration-slow)] [transition-timing-function:var(--ease-luxury)] group-hover:scale-105"
      />
      <div v-else class="flex h-full w-full items-center justify-center bg-sand-100 text-sand-400">
        <UIcon name="ph:image-bold" class="size-12" />
      </div>

      <!-- Top badges -->
      <div class="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <UBadge v-if="villa.featured" color="gold" variant="solid" :label="$t('villa.featured')" />
        <span v-else></span>
        <div class="flex gap-1.5">
          <UBadge
            v-if="villa.bedrooms >= 4"
            color="ivory"
            variant="outline"
            :label="$t('villa.luxury')"
          />
        </div>
      </div>

      <!-- Bottom price chip -->
      <div class="absolute inset-x-3 bottom-3 flex items-end justify-between">
        <span class="rounded-[var(--radius-md)] bg-charcoal/70 px-3 py-1.5 font-sans text-sm font-semibold text-ivory backdrop-blur-sm">
          {{ formatIDR(villa.basePriceIdr) }}
          <span class="text-xs font-normal text-ivory/70">{{ $t('common.perNight') }}</span>
        </span>
      </div>
    </div>

    <!-- Body -->
    <div class="p-5">
      <p class="eyebrow !text-xs">{{ villa.areaName }}</p>
      <h3 class="mt-1.5 font-serif text-xl text-charcoal">{{ villa.name }}</h3>
      <p v-if="villa.summary" class="mt-2 line-clamp-2 text-sm text-muted">{{ villa.summary }}</p>

      <!-- Capacity row -->
      <div class="mt-4 flex items-center gap-4 text-xs text-muted">
        <span class="inline-flex items-center gap-1.5">
          <UIcon name="ph:bed-bold" class="size-4 text-jungle-600" />
          {{ villa.bedrooms }} {{ $t('villa.bedrooms') }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <UIcon name="ph:shower-bold" class="size-4 text-jungle-600" />
          {{ villa.bathrooms }} {{ $t('villa.bathrooms') }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <UIcon name="ph:users-bold" class="size-4 text-jungle-600" />
          {{ villa.maxGuests }} {{ $t('villa.guests') }}
        </span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

interface VillaCardData {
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

const props = defineProps<{ villa: VillaCardData }>()

const { t: $t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()

function navigate() {
  router.push(localePath(`/villas/${props.villa.slug}`))
}
</script>
