<template>
  <div>
    <!-- ============ Hero / page header ============ -->
    <section class="border-b border-sand-200 bg-gradient-to-b from-jungle-50 to-ivory">
      <div class="container-editorial py-16 md:py-24">
        <p class="eyebrow">{{ $t('nav.design') }}</p>
        <h1 class="mt-4 max-w-3xl font-serif text-h1 text-jungle-900">
          {{ $t('design.title') }}
        </h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          {{ $t('design.subtitle') }}
        </p>
      </div>
    </section>

    <div class="container-editorial py-16 lg:py-24 space-y-24">

      <!-- ============ Palette ============ -->
      <section>
        <BhSectionHeading
          :eyebrow="$t('design.swatch.ivory')"
          :title="$t('design.section.palette')"
          :description="$t('design.section.paletteDesc')"
        />
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <PaletteCard
            v-for="p in palette"
            :key="p.label"
            :label="p.label"
            :shades="p.shades"
            :contrast="p.contrast"
          />
        </div>
      </section>

      <!-- ============ Typography ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Typography"
          :title="$t('design.section.typography')"
          :description="$t('design.section.typographyDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft">
          <div class="space-y-6 p-6 md:p-8">
            <TypeRow name="Display" font="serif" size="text-display" :sample="$t('design.typeSample.display')" />
            <TypeRow name="H1" font="serif" size="text-h1" :sample="$t('design.typeSample.h1')" />
            <TypeRow name="H2" font="serif" size="text-h2" :sample="$t('design.typeSample.h2')" />
            <TypeRow name="H3" font="serif" size="text-h3" :sample="$t('design.typeSample.h3')" />
            <TypeRow name="H4" font="serif" size="text-h4" :sample="$t('design.typeSample.h4')" />
            <TypeRow name="Lead" font="sans" size="text-lead" :sample="$t('design.typeSample.lead')" />
            <TypeRow name="Body" font="sans" size="text-body" :sample="$t('design.typeSample.body')" />
            <TypeRow name="Small" font="sans" size="text-small" :sample="$t('design.typeSample.small')" />
            <div class="border-t border-sand-200 pt-6">
              <p class="eyebrow">{{ $t('design.typeSample.eyebrow') }}</p>
              <p class="mt-2 text-charcoal-soft">{{ $t('design.title') }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ Buttons ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Buttons"
          :title="$t('design.section.buttons')"
          :description="$t('design.section.buttonsDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 md:p-8">
          <p class="eyebrow mb-3">Variants</p>
          <div class="flex flex-wrap items-center gap-3">
            <UButton color="primary" variant="solid" label="Solid" icon="ph:check-bold" />
            <UButton color="primary" variant="outline" label="Outline" icon="ph:arrow-right-bold" trailing />
            <UButton color="primary" variant="soft" label="Soft" />
            <UButton color="primary" variant="subtle" label="Subtle" />
            <UButton color="primary" variant="ghost" label="Ghost" />
            <UButton color="primary" variant="link" label="Link" />
          </div>

          <p class="eyebrow mb-3 mt-8">Colors</p>
          <div class="flex flex-wrap items-center gap-3">
            <UButton color="primary" label="Primary (jungle)" />
            <UButton color="secondary" label="Secondary (sand)" />
            <UButton color="neutral" label="Neutral (charcoal)" />
            <UButton color="warning" label="Warning (gold)" />
            <UButton color="error" label="Error" />
          </div>

          <p class="eyebrow mb-3 mt-8">Sizes (all ≥ 44px tap target)</p>
          <div class="flex flex-wrap items-center gap-3">
            <UButton size="xs" label="xs" />
            <UButton size="sm" label="sm" />
            <UButton size="md" label="md" />
            <UButton size="lg" label="lg" />
            <UButton size="xl" label="xl" />
          </div>

          <p class="eyebrow mb-3 mt-8">States</p>
          <div class="flex flex-wrap items-center gap-3">
            <UButton label="Default" />
            <UButton label="Disabled" disabled />
            <UButton label="Loading" :loading="true" />
            <UButton icon="ph:bookmark-bold" label="Icon" />
            <UButton icon="ph:arrow-right-bold" label="Trailing" trailing />
          </div>
        </div>
      </section>

      <!-- ============ Inputs ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Forms"
          :title="$t('design.section.inputs')"
          :description="$t('design.section.inputsDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 md:p-8">
          <div class="grid gap-6 md:grid-cols-2">
            <UFormField label="Email" description="We'll never share your email.">
              <UInput placeholder="you@example.com" icon="ph:envelope-bold" class="w-full" />
            </UFormField>

            <UFormField label="Phone" hint="Include country code">
              <UInput placeholder="+62 812 3456 7890" icon="ph:phone-bold" class="w-full" />
            </UFormField>

            <UFormField label="Area">
              <USelectMenu
                :items="[{ label: 'Canggu', value: 'canggu' }, { label: 'Ubud', value: 'ubud' }]"
                placeholder="Select area"
                icon="ph:map-pin-bold"
                class="w-full"
              />
            </UFormField>

            <UFormField label="Date">
              <UInput type="date" icon="ph:calendar-bold" class="w-full" />
            </UFormField>

            <UFormField label="Error state" error="This field is required">
              <UInput placeholder="Try typing…" icon="ph:warning-bold" class="w-full" />
            </UFormField>

            <UFormField label="Disabled">
              <UInput placeholder="Disabled input" disabled class="w-full" />
            </UFormField>
          </div>
        </div>
      </section>

      <!-- ============ Modal ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Overlay"
          :title="$t('design.section.modal')"
          :description="$t('design.section.modalDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 md:p-8">
          <UButton
            color="primary"
            variant="solid"
            :label="$t('design.demo.openModal')"
            icon="ph:browser-bold"
            @click="modalOpen = true"
          />
          <UModal v-model:open="modalOpen" :title="$t('design.demo.modalTitle')">
            <template #body>
              <p class="text-sm leading-relaxed text-muted">{{ $t('design.demo.modalBody') }}</p>
            </template>
            <template #footer>
              <UButton color="neutral" variant="ghost" :label="$t('common.cancel')" @click="modalOpen = false" />
              <UButton color="primary" variant="solid" :label="$t('design.demo.confirm')" icon="ph:arrow-right-bold" trailing />
            </template>
          </UModal>
        </div>
      </section>

      <!-- ============ Cards ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Surface"
          :title="$t('design.section.cards')"
          :description="$t('design.section.cardsDesc')"
        />
        <div class="grid gap-6 md:grid-cols-3">
          <UCard class="hover-lift">
            <template #header>
              <p class="eyebrow">Default</p>
              <p class="mt-1 font-serif text-lg">{{ $t('design.demo.cardTitle') }}</p>
            </template>
            <p class="text-sm text-muted">{{ $t('design.demo.cardDescription') }}</p>
            <template #footer>
              <UButton size="sm" variant="link" label="View" icon="ph:arrow-right-bold" trailing />
            </template>
          </UCard>

          <UCard class="hover-lift bg-jungle-800 !border-jungle-700">
            <template #header>
              <p class="eyebrow !text-gold-300">Inverted</p>
              <p class="mt-1 font-serif text-lg !text-ivory">{{ $t('design.demo.cardTitle') }}</p>
            </template>
            <p class="text-sm !text-ivory/70">{{ $t('design.demo.cardDescription') }}</p>
            <template #footer>
              <UButton size="sm" variant="link" color="warning" label="View" icon="ph:arrow-right-bold" trailing />
            </template>
          </UCard>

          <UCard class="hover-lift">
            <template #header>
              <p class="eyebrow">Pricing</p>
              <p class="mt-1 font-serif text-lg">Villa Campuhan</p>
            </template>
            <div class="flex items-end justify-between">
              <div>
                <p class="font-serif text-2xl text-jungle-800">Rp 5.6 jt</p>
                <p class="text-xs text-muted">{{ $t('common.perNight') }}</p>
              </div>
              <UBadge color="gold" variant="solid" label="4 BR" />
            </div>
            <template #footer>
              <UButton size="sm" color="primary" variant="solid" label="Book" class="w-full" />
            </template>
          </UCard>
        </div>
      </section>

      <!-- ============ Badges ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Pill"
          :title="$t('design.section.badges')"
          :description="$t('design.section.badgesDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 md:p-8">
          <div class="flex flex-wrap items-center gap-3">
            <UBadge color="jungle" variant="solid" label="Solid jungle" />
            <UBadge color="gold" variant="solid" label="Solid gold" />
            <UBadge color="sand" variant="solid" label="Solid sand" />
            <UBadge color="ivory" variant="outline" label="Outline ivory" />
          </div>
          <p class="eyebrow mb-3 mt-6">Variants</p>
          <div class="flex flex-wrap items-center gap-3">
            <UBadge color="jungle" variant="soft" label="Soft" />
            <UBadge color="jungle" variant="outline" label="Outline" />
            <UBadge color="gold" variant="subtle" label="Subtle gold" />
          </div>
        </div>
      </section>

      <!-- ============ Bali Haven custom components ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Composite"
          :title="$t('design.section.components')"
          :description="$t('design.section.componentsDesc')"
        />

        <!-- VillaCard -->
        <p class="eyebrow mb-3">BhVillaCard</p>
        <div class="grid gap-6 md:grid-cols-3">
          <BhVillaCard :villa="sampleVilla" />
          <BhVillaCard :villa="sampleVilla2" />
          <BhVillaCard :villa="sampleVilla3" />
        </div>

        <!-- SearchBar -->
        <p class="eyebrow mb-3 mt-12">BhSearchBar</p>
        <BhSearchBar />

        <!-- Skeleton -->
        <p class="eyebrow mb-3 mt-12">BhSkeleton</p>
        <div class="grid gap-6 md:grid-cols-3">
          <BhSkeleton />
          <BhSkeleton />
          <BhSkeleton />
        </div>

        <!-- EmptyState + ErrorState -->
        <p class="eyebrow mb-3 mt-12">BhEmptyState & BhErrorState</p>
        <div class="grid gap-6 md:grid-cols-2">
          <BhEmptyState
            :title="$t('design.demo.emptyTitle')"
            :description="$t('design.demo.emptyDescription')"
            icon="ph:map-trifold-bold"
          >
            <template #action>
              <UButton class="mt-6" color="primary" variant="solid" :label="$t('search.cta')" icon="ph:magnifying-glass-bold" />
            </template>
          </BhEmptyState>
          <BhErrorState
            :title="$t('design.demo.errorTitle')"
            :description="$t('design.demo.errorDescription')"
            :retry="true"
            @retry="() => {}"
          />
        </div>
      </section>

      <!-- ============ Motion ============ -->
      <section>
        <BhSectionHeading
          eyebrow="Animation"
          :title="$t('design.section.motion')"
          :description="$t('design.section.motionDesc')"
        />
        <div class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 md:p-8">
          <p class="text-sm text-muted">
            Navigasi antar halaman menggunakan transisi <code class="rounded bg-ivory-deep px-1.5 py-0.5 font-mono text-xs">page</code>
            yang didefinisikan di <code class="rounded bg-ivory-deep px-1.5 py-0.5 font-mono text-xs">nuxt.config.ts</code>.
            Pemakai dengan preferensi <code class="rounded bg-ivory-deep px-1.5 py-0.5 font-mono text-xs">prefers-reduced-motion: reduce</code>
            akan mendapat transisi instan tanpa transform.
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <UButton color="primary" variant="solid" label="Hover me" icon="ph:cursor-bold" class="hover-lift" />
            <UButton color="neutral" variant="outline" label="Tap target ≥ 44px" icon="ph:hand-tap-bold" />
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

useSeoMeta({
  title: () => `${$t('design.title')} — Bali Haven`,
  description: () => $t('design.subtitle'),
})

// ---- Palette data ----
const palette = [
  {
    label: 'Ivory',
    shades: [
      { name: 'ivory', hex: '#F7F3EC' },
      { name: 'ivory-soft', hex: '#FBF8F2' },
      { name: 'ivory-deep', hex: '#EFE7D5' },
    ],
    contrast: '15:1 on charcoal',
  },
  {
    label: 'Sand',
    shades: [
      { name: 'sand-100', hex: '#F1E9D6' },
      { name: 'sand-300', hex: '#D2BB88' },
      { name: 'sand-500', hex: '#B08847' },
      { name: 'sand-700', hex: '#6F5430' },
    ],
    contrast: '4:1 on ivory',
  },
  {
    label: 'Jungle',
    shades: [
      { name: 'jungle-300', hex: '#8BB07D' },
      { name: 'jungle-500', hex: '#3F6F37' },
      { name: 'jungle-700', hex: '#234021' },
      { name: 'jungle-900', hex: '#15301C' },
    ],
    contrast: '11:1 on ivory',
  },
  {
    label: 'Charcoal',
    shades: [
      { name: 'charcoal-muted', hex: '#3A3833' },
      { name: 'charcoal-soft', hex: '#2A2824' },
      { name: 'charcoal', hex: '#1C1B18' },
    ],
    contrast: '15:1 on ivory',
  },
  {
    label: 'Gold',
    shades: [
      { name: 'gold-300', hex: '#E6CF8A' },
      { name: 'gold-400', hex: '#D4B665' },
      { name: 'gold-600', hex: '#95793A' },
    ],
    contrast: '8.5:1 on charcoal',
  },
] as const

// ---- Sample villas ----
const sampleVilla = {
  id: '01TEST',
  slug: 'villa-petitenget-seminyak',
  name: 'Villa Petitenget',
  summary: 'Villa mewah 4 kamar di Seminyak, langkah ke Pantai Petitenget dan beach club.',
  areaSlug: 'seminyak',
  areaName: 'Seminyak',
  bedrooms: 4,
  bathrooms: 4,
  maxGuests: 8,
  basePriceIdr: 7_200_000,
  currency: 'IDR',
  featured: true,
  coverImage: {
    url: 'https://images.unsplash.com/photo-1571896349842-33c891248477?w=800&q=80&auto=format&fit=crop',
    alt: 'Villa pool',
    photographerName: 'Antonio Araujo',
    photographerUrl: 'https://unsplash.com/@antonioaaaraujo',
  },
}

const sampleVilla2 = {
  ...sampleVilla,
  id: '02TEST',
  slug: 'villa-alam-ubud',
  name: 'Villa Alam Ubud',
  summary: 'Villa kontemporer 2 kamar di Ubud menghadap sawah Tegallalang.',
  areaSlug: 'ubud',
  areaName: 'Ubud',
  bedrooms: 2,
  bathrooms: 2,
  maxGuests: 4,
  basePriceIdr: 3_200_000,
  featured: false,
  coverImage: {
    url: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800&q=80&auto=format&fit=crop',
    alt: 'Ubud villa pool',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
}

const sampleVilla3 = {
  ...sampleVilla,
  id: '03TEST',
  slug: 'villa-uluwatu-cliff',
  name: 'Villa Uluwatu Cliff',
  summary: 'Villa megah 5 kamar di tebing Uluwatu dengan pemandangan Samudra Hindia.',
  areaSlug: 'uluwatu',
  areaName: 'Uluwatu',
  bedrooms: 5,
  bathrooms: 5,
  maxGuests: 10,
  basePriceIdr: 12_500_000,
  featured: true,
  coverImage: {
    url: 'https://images.unsplash.com/photo-1610642372651-fe6e7bc60887?w=800&q=80&auto=format&fit=crop',
    alt: 'Infinity pool Uluwatu',
    photographerName: 'Unsplash Contributor',
    photographerUrl: 'https://unsplash.com/',
  },
}

// ---- Modal state ----
const modalOpen = ref(false)
</script>
