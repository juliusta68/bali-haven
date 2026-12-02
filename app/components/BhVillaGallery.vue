<template>
  <div data-testid="bh-villagallery">
    <!-- Main image -->
    <div class="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-lg)] bg-sand-100">
      <img
        v-if="current"
        :src="current.url"
        :alt="locale === 'en' ? current.altEn : current.altId"
        class="h-full w-full cursor-zoom-in object-cover transition-transform duration-[var(--duration-base)]"
        @click="openLightbox(activeIndex)"
        @error="onImgError"
      />

      <!-- Photo count badge (top-right) -->
      <button
        type="button"
        class="absolute bottom-3 right-3 inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-charcoal/70 px-3 py-1.5 text-xs text-ivory backdrop-blur-sm hover:bg-charcoal/85"
        @click="openLightbox(activeIndex)"
      >
        <UIcon name="ph:images-bold" class="size-4" />
        {{ images.length }} {{ $t('villa.photos') }}
      </button>

      <!-- Nav arrows (desktop) -->
      <button
        v-if="images.length > 1"
        type="button"
        class="icon-only absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 rounded-full bg-charcoal/60 text-ivory backdrop-blur-sm hover:bg-charcoal/80 md:flex"
        :aria-label="$t('villa.prevPhoto')"
        @click="prev"
      >
        <UIcon name="ph:caret-left-bold" class="size-5" />
      </button>
      <button
        v-if="images.length > 1"
        type="button"
        class="icon-only absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 rounded-full bg-charcoal/60 text-ivory backdrop-blur-sm hover:bg-charcoal/80 md:flex"
        :aria-label="$t('villa.nextPhoto')"
        @click="next"
      >
        <UIcon name="ph:caret-right-bold" class="size-5" />
      </button>

      <!-- Credit (bottom-left, subtle) -->
      <p
        v-if="current?.photographerName"
        class="absolute bottom-3 left-3 text-[10px] text-ivory/60"
      >
        {{ $t('villa.photoCredit') }}: {{ current.photographerName }}
      </p>
    </div>

    <!-- Thumbnail strip -->
    <div v-if="images.length > 1" class="mt-3 flex gap-2 overflow-x-auto pb-2">
      <button
        v-for="(img, i) in images"
        :key="img.id"
        type="button"
        class="relative aspect-square w-20 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border-2 transition-colors"
        :class="i === activeIndex ? 'border-jungle-600' : 'border-transparent hover:border-sand-300'"
        :aria-label="$t('villa.viewPhoto', { n: i + 1 })"
        @click="setActive(i)"
      >
        <img :src="img.url" :alt="img.altId || ''" class="h-full w-full object-cover" loading="lazy" />
      </button>
    </div>

    <!-- Lightbox (fullscreen) -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-opacity duration-[var(--duration-base)]"
        leave-active-class="transition-opacity duration-[var(--duration-base)]"
        enter-from-class="opacity-0"
        leave-to-class="opacity-0"
      >
        <div
          v-if="lightboxOpen"
          class="fixed inset-0 z-[100] flex flex-col bg-charcoal/95 backdrop-blur-md"
          data-testid="bh-lightbox"
          @touchstart="onTouchStart"
          @touchmove="onTouchMove"
          @touchend="onTouchEnd"
        >
          <!-- Top bar -->
          <div class="flex items-center justify-between px-4 py-3 text-ivory">
            <span class="text-sm">{{ activeIndex + 1 }} / {{ images.length }}</span>
            <button
              type="button"
              class="icon-only rounded-full text-ivory hover:bg-ivory/10"
              :aria-label="$t('common.close')"
              @click="closeLightbox"
            >
              <UIcon name="ph:x-bold" class="size-6" />
            </button>
          </div>

          <!-- Image -->
          <div class="relative flex flex-1 items-center justify-center overflow-hidden px-4">
            <img
              v-if="current"
              :src="current.url"
              :alt="locale === 'en' ? current.altEn : current.altId"
              class="max-h-full max-w-full object-contain"
            />

            <!-- Prev/next arrows -->
            <button
              v-if="images.length > 1"
              type="button"
              class="icon-only absolute left-3 top-1/2 size-12 -translate-y-1/2 rounded-full bg-ivory/10 text-ivory hover:bg-ivory/20"
              :aria-label="$t('villa.prevPhoto')"
              @click.stop="prev"
            >
              <UIcon name="ph:caret-left-bold" class="size-6" />
            </button>
            <button
              v-if="images.length > 1"
              type="button"
              class="icon-only absolute right-3 top-1/2 size-12 -translate-y-1/2 rounded-full bg-ivory/10 text-ivory hover:bg-ivory/20"
              :aria-label="$t('villa.nextPhoto')"
              @click.stop="next"
            >
              <UIcon name="ph:caret-right-bold" class="size-6" />
            </button>
          </div>

          <!-- Caption -->
          <div v-if="current?.photographerName" class="px-4 py-3 text-center text-xs text-ivory/60">
            {{ $t('villa.photoCredit') }}: {{ current.photographerName }}
            <a
              v-if="current.photographerUrl"
              :href="current.photographerUrl"
              target="_blank"
              rel="noopener"
              class="ml-1 underline hover:text-ivory"
            >Unsplash</a>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
const { t: $t, locale } = useI18n()

interface GalleryImage {
  id: string
  url: string
  altId: string | null
  altEn: string | null
  photographerName: string | null
  photographerUrl: string | null
  isCover: boolean
  position: number
}

const props = defineProps<{ images: GalleryImage[] }>()

const activeIndex = ref(0)
const lightboxOpen = ref(false)

const current = computed(() => props.images[activeIndex.value])

function setActive(i: number) {
  activeIndex.value = i
}

function next() {
  activeIndex.value = (activeIndex.value + 1) % props.images.length
}

function prev() {
  activeIndex.value = (activeIndex.value - 1 + props.images.length) % props.images.length
}

function openLightbox(i: number) {
  activeIndex.value = i
  lightboxOpen.value = true
  document.body.style.overflow = 'hidden'
}

function closeLightbox() {
  lightboxOpen.value = false
  document.body.style.overflow = ''
}

// Keyboard navigation
function onKeydown(e: KeyboardEvent) {
  if (!lightboxOpen.value) return
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})

// Touch swipe for mobile
let touchStartX = 0
let touchEndX = 0

function onTouchStart(e: TouchEvent) {
  touchStartX = e.touches[0]?.clientX ?? 0
}

function onTouchMove(e: TouchEvent) {
  touchEndX = e.touches[0]?.clientX ?? 0
}

function onTouchEnd() {
  const diff = touchEndX - touchStartX
  if (Math.abs(diff) > 50) {
    if (diff > 0) prev()
    else next()
  }
  touchStartX = 0
  touchEndX = 0
}

function onImgError(e: Event) {
  const img = e.target as HTMLImageElement
  img.style.background = 'var(--color-sand-100)'
}
</script>
