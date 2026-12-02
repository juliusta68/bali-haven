<template>
  <div>
    <!-- Hero full-bleed -->
    <BhHero
      :eyebrow="$t('app.tagline')"
      :title="$t('home.heroTitle')"
      :subtitle="$t('home.heroSubtitle')"
      :primary-cta="$t('home.ctaBrowse')"
      :secondary-cta="$t('home.ctaContact')"
      image-src="https://images.unsplash.com/photo-1604999565976-8913ad2ddb7c?w=1920&q=80&auto=format&fit=crop"
      :image-alt="$t('home.heroTitle')"
    />

    <div class="container-editorial py-section lg:py-section-lg space-y-section-lg">

      <!-- Mobile SearchBar (below hero) -->
      <div class="md:hidden">
        <BhSearchBar />
      </div>

      <!-- Featured villas -->
      <section>
        <BhSectionHeading
          :eyebrow="$t('home.featuredTitle')"
          :title="$t('home.featuredTitle')"
          :description="$t('home.featuredDesc')"
        >
          <template #action>
            <UButton
              color="neutral"
              variant="ghost"
              size="md"
              :label="$t('common.viewAll')"
              icon="ph:arrow-right-bold"
              trailing
              :to="localePath('/villas?featuredOnly=true')"
            />
          </template>
        </BhSectionHeading>

        <BhVillaGrid
          :villas="featured?.items || []"
          :pending="pendingFeatured"
          :error="featuredError"
          :skeleton-count="4"
          @retry="refreshFeatured()"
        />
      </section>

      <!-- Areas exploration -->
      <section>
        <BhSectionHeading
          :eyebrow="$t('home.areasTitle')"
          :title="$t('home.areasTitle')"
          :description="$t('home.areasDesc')"
        />
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <BhAreaCard
            v-for="area in areas?.slice(0, 6) || []"
            :key="area.id"
            :area="area"
          />
        </div>
      </section>

      <!-- Testimonials -->
      <section>
        <BhSectionHeading
          :eyebrow="$t('home.testimonialsTitle')"
          :title="$t('home.testimonialsTitle')"
          :description="$t('home.testimonialsDesc')"
        />
        <div class="grid gap-6 md:grid-cols-3">
          <BhTestimonialCard
            v-for="t in testimonials?.items || []"
            :key="t.id"
            :testimonial="t"
          />
        </div>
      </section>

      <!-- CTA strip -->
      <section class="overflow-hidden rounded-[var(--radius-lg)] bg-jungle-800 px-6 py-12 text-center md:px-12 md:py-16">
        <p class="font-sans text-xs uppercase tracking-[0.25em] text-gold-300">{{ $t('home.ctaContact') }}</p>
        <h2 class="mx-auto mt-4 max-w-2xl font-serif text-3xl text-ivory md:text-4xl">
          {{ $t('home.heroTitle') }}
        </h2>
        <p class="mx-auto mt-4 max-w-xl text-sm text-ivory/70">
          {{ $t('home.heroSubtitle') }}
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <UButton
            color="primary"
            variant="solid"
            size="lg"
            :label="$t('home.ctaBrowse')"
            icon="ph:arrow-right-bold"
            trailing
            :to="localePath('/villas')"
            class="!bg-gold-400 !text-charcoal hover:!bg-gold-300"
          />
          <UButton
            color="neutral"
            variant="outline"
            size="lg"
            :label="$t('home.ctaContact')"
            :to="localePath('/contact')"
            class="!border-ivory/40 !text-ivory hover:!bg-ivory/10"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()
const { locale } = useI18n()

// Featured villas
const { data: featured, pending: pendingFeatured, error: featuredError, refresh: refreshFeatured } = useFetch('/api/villas/featured', {
  query: { locale, limit: 4 },
  transform: (res: any) => res.data,
  default: () => ({ items: [] }),
})

// Areas
const { data: areas } = useFetch('/api/areas', {
  query: { locale },
  transform: (res: any) => res.data,
  default: () => [],
})

// Testimonials
const { data: testimonials } = useFetch('/api/testimonials', {
  query: { locale },
  transform: (res: any) => res.data,
  default: () => ({ items: [] }),
})

// SEO
useSeoMeta({
  title: () => `${$t('app.name')} — ${$t('app.tagline')}`,
  description: () => $t('app.description'),
  ogTitle: () => $t('home.heroTitle'),
  ogDescription: () => $t('home.heroSubtitle'),
  ogType: 'website',
  ogImage: 'https://images.unsplash.com/photo-1604999565976-8913ad2ddb7c?w=1200&q=80&auto=format&fit=crop',
})

// hreflang alternates — handled by @nuxtjs/i18n SEO module automatically
</script>
