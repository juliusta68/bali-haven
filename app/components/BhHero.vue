<template>
  <section class="relative -mt-16 min-h-[88vh] w-full overflow-hidden lg:-mt-20" data-testid="bh-hero">
    <!-- Background image -->
    <div class="absolute inset-0">
      <img
        :src="imageSrc"
        :alt="imageAlt"
        class="h-full w-full object-cover"
        fetchpriority="high"
        @error="onImageError"
      />
      <!-- Editorial gradient overlay: dark bottom for legibility -->
      <div class="absolute inset-0 bg-gradient-to-b from-charcoal/30 via-charcoal/40 to-charcoal/70" />
      <div class="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-transparent to-transparent" />
    </div>

    <!-- Content -->
    <div class="relative z-10 flex min-h-[88vh] flex-col justify-end pb-12 pt-32 lg:pb-20">
      <div class="container-editorial">
        <p class="font-sans text-xs uppercase tracking-[0.25em] text-gold-300 md:text-sm">
          {{ eyebrow }}
        </p>
        <h1 class="mt-5 max-w-4xl font-serif text-4xl leading-tight text-ivory md:text-6xl lg:text-7xl">
          {{ title }}
        </h1>
        <p v-if="subtitle" class="mt-5 max-w-2xl text-base leading-relaxed text-ivory/85 md:text-lg">
          {{ subtitle }}
        </p>

        <!-- CTAs (mobile shows just one) -->
        <div class="mt-8 flex flex-wrap gap-3">
          <UButton
            color="primary"
            variant="solid"
            size="lg"
            :label="primaryCta"
            icon="ph:arrow-right-bold"
            trailing
            :to="localePath('/villas')"
            class="!bg-gold-400 !text-charcoal hover:!bg-gold-300"
          />
          <UButton
            color="neutral"
            variant="outline"
            size="lg"
            :label="secondaryCta"
            :to="localePath('/contact')"
            class="!border-ivory/40 !text-ivory hover:!bg-ivory/10"
          />
        </div>
      </div>

      <!-- SearchBar pinned above the fold, full-width on desktop -->
      <div class="container-editorial mt-10 hidden md:block lg:mt-12">
        <BhSearchBar />
      </div>
    </div>

    <!-- Scroll hint -->
    <div class="absolute bottom-4 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-ivory/60 md:flex">
      <span class="text-xs uppercase tracking-widest">{{ $t('home.scrollDown') }}</span>
      <UIcon name="ph:caret-down-bold" class="size-4 animate-bounce" />
    </div>
  </section>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    subtitle?: string
    primaryCta?: string
    secondaryCta?: string
    imageSrc: string
    imageAlt: string
  }>(),
  {
    eyebrow: 'Bali Haven',
    primaryCta: 'Jelajahi villa',
    secondaryCta: 'Concierge',
  },
)

function onImageError(e: Event) {
  // Fallback to a solid color if hero image fails
  const img = e.target as HTMLImageElement
  img.style.display = 'none'
}
</script>
