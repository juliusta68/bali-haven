<template>
  <div>
    <!-- Loading state -->
    <div v-if="pending" class="container-editorial py-16">
      <USkeleton class="h-8 w-64" />
      <USkeleton class="mt-4 h-4 w-96" />
      <USkeleton class="mt-8 aspect-[16/10] w-full rounded-[var(--radius-lg)]" />
    </div>

    <!-- Error state -->
    <BhErrorState
      v-else-if="error || !villa"
      :title="$t('error.notFoundTitle')"
      :description="$t('error.notFoundDescription')"
      :retry="true"
      @retry="refresh()"
    />

    <!-- Villa detail -->
    <div v-else>
      <!-- Breadcrumb + heading -->
      <div class="container-editorial pt-8 lg:pt-12">
        <nav class="flex items-center gap-2 text-xs text-muted" aria-label="Breadcrumb">
          <NuxtLink :to="localePath('/')" class="hover:text-jungle-700">{{ $t('nav.home') }}</NuxtLink>
          <UIcon name="ph:caret-right-bold" class="size-3" />
          <NuxtLink :to="localePath('/villas')" class="hover:text-jungle-700">{{ $t('nav.villas') }}</NuxtLink>
          <UIcon name="ph:caret-right-bold" class="size-3" />
          <NuxtLink :to="localePath(`/villas?area=${villa.areaSlug}`)" class="hover:text-jungle-700">{{ villa.areaName }}</NuxtLink>
        </nav>

        <div class="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p class="eyebrow !text-gold-600">{{ villa.areaName }}</p>
            <h1 class="mt-1.5 font-serif text-4xl text-jungle-900 md:text-5xl">{{ villa.name }}</h1>
            <p v-if="villa.summary" class="mt-2 max-w-2xl text-base text-muted">{{ villa.summary }}</p>
          </div>
          <div class="flex items-center gap-2">
            <UBadge v-if="villa.featured" color="gold" variant="solid" :label="$t('villa.featured')" />
            <UBadge color="jungle" variant="soft" :label="`${villa.bedrooms} ${$t('villa.bedrooms')}`" />
          </div>
        </div>
      </div>

      <!-- Gallery -->
      <div class="container-editorial mt-8">
        <BhVillaGallery :images="villa.images" />
      </div>

      <!-- Main content + sticky booking card -->
      <div class="container-editorial mt-12 grid gap-10 lg:grid-cols-[1fr_400px]">
        <!-- Left column -->
        <div class="space-y-12">
          <!-- Quick facts -->
          <section class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <QuickFact icon="ph:bed-bold" :label="$t('villa.bedrooms')" :value="String(villa.bedrooms)" />
            <QuickFact icon="ph:shower-bold" :label="$t('villa.bathrooms')" :value="String(villa.bathrooms)" />
            <QuickFact icon="ph:users-bold" :label="$t('villa.maxGuests')" :value="String(villa.maxGuests)" />
            <QuickFact icon="ph:resize-bold" :label="$t('villa.size')" :value="villa.sizeSqm ? `${villa.sizeSqm} m²` : '—'" />
          </section>

          <!-- Description -->
          <section v-if="villa.description">
            <BhSectionHeading
              :eyebrow="$t('villa.descriptionTitle')"
              :title="$t('villa.descriptionTitle')"
              :divider="false"
            />
            <p class="whitespace-pre-line text-base leading-relaxed text-charcoal-soft">{{ villa.description }}</p>
          </section>

          <!-- Amenities -->
          <section>
            <BhSectionHeading
              :eyebrow="$t('villa.amenitiesTitle')"
              :title="$t('villa.amenitiesTitle')"
              :divider="false"
            />
            <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div
                v-for="a in villa.amenities"
                :key="a.slug"
                class="flex items-center gap-3 rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft px-3 py-2.5"
              >
                <UIcon :name="a.icon || 'ph:check-circle-bold'" class="size-5 text-jungle-600" />
                <span class="text-sm text-charcoal-soft">{{ a.name }}</span>
              </div>
            </div>
          </section>

          <!-- Availability calendar -->
          <section>
            <BhSectionHeading
              :eyebrow="$t('villa.seasonalRatesTitle')"
              :title="$t('villa.seasonalRatesTitle')"
              :description="$t('villa.calendarHint')"
              :divider="false"
            />
            <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
              <BhAvailabilityCalendar :calendar="calendar" @select="onDateSelect" />
            </div>

            <!-- Seasonal rates table -->
            <div class="mt-6 overflow-hidden rounded-[var(--radius-md)] border border-sand-200">
              <table class="w-full text-sm">
                <thead class="bg-ivory-deep text-left">
                  <tr>
                    <th class="px-4 py-2 font-semibold text-charcoal">{{ $t('villa.rateName') }}</th>
                    <th class="px-4 py-2 font-semibold text-charcoal">{{ $t('villa.ratePeriod') }}</th>
                    <th class="px-4 py-2 text-right font-semibold text-charcoal">IDR/{{ $t('villa.perNight') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="rate in villa.seasonalRates" :key="rate.name + rate.startDate" class="border-t border-sand-200">
                    <td class="px-4 py-2.5 text-charcoal-soft">{{ rate.name }}</td>
                    <td class="px-4 py-2.5 text-muted">{{ rate.startDate }} → {{ rate.endDate }}</td>
                    <td class="px-4 py-2.5 text-right font-medium text-jungle-800">{{ formatIDR(rate.priceIdr) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Location -->
          <section>
            <BhLocationMap
              :area-name="villa.areaName"
              :address="villa.address"
              :latitude="villa.latitude"
              :longitude="villa.longitude"
            />
          </section>

          <!-- House rules -->
          <section>
            <BhHouseRules />
          </section>
        </div>

        <!-- Right column: sticky booking card (desktop) -->
        <aside class="hidden lg:block">
          <div class="sticky top-24">
            <BhBookingCard
              ref="bookingCardRef"
              :villa="villa"
              :pricing="pricing"
              :pricing-pending="pricingPending"
              :availability="availability"
              @book="onBook"
            />
          </div>
        </aside>
      </div>

      <!-- Mobile bottom sheet booking -->
      <div class="lg:hidden">
        <div class="sticky bottom-0 z-30 border-t border-sand-200 bg-ivory-soft px-4 py-3 shadow-[var(--shadow-lg)]">
          <div class="flex items-center justify-between">
            <div>
              <p class="font-serif text-lg text-jungle-800">{{ formatIDR(villa.basePriceIdr) }}</p>
              <p class="text-xs text-muted">{{ $t('common.perNight') }}</p>
            </div>
            <UButton
              color="primary"
              variant="solid"
              size="md"
              :label="$t('booking.selectDates')"
              icon="ph:calendar-bold"
              @click="mobileSheetOpen = true"
            />
          </div>
        </div>

        <BhBottomSheet
          :open="mobileSheetOpen"
          :price-per-night="villa.basePriceIdr"
          @close="mobileSheetOpen = false"
        >
          <BhBookingCard
            ref="mobileBookingCardRef"
            :villa="villa"
            :pricing="pricing"
            :pricing-pending="pricingPending"
            :availability="availability"
            @book="onBook"
          />
        </BhBottomSheet>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { locale } = useI18n()

const slug = computed(() => route.params.slug as string)

// ---- Fetch villa detail ----
const { data: res, pending, error, refresh } = useFetch(() => `/api/villas/${slug.value}`, {
  query: { locale },
  transform: (r: any) => r,
  default: () => null,
})

const villa = computed(() => res.value?.data)
const schema = computed(() => res.value?.schema)

// ---- Calendar ----
const calendar = useAvailabilityCalendar(() => villa.value?.id || '')

function onDateSelect(day: any) {
  // Pre-fill booking card check-in date
  if (bookingCardRef.value) {
    bookingCardRef.value.checkIn = day.date
  }
  if (mobileBookingCardRef.value) {
    mobileBookingCardRef.value.checkIn = day.date
  }
}

// ---- Booking card refs ----
const bookingCardRef = ref()
const mobileBookingCardRef = ref()

// ---- Pricing + availability (reactive to dates in booking card) ----
const pricingCheckIn = ref('')
const pricingCheckOut = ref('')

watch([bookingCardRef, mobileBookingCardRef] as any, () => {
  // Sync dates from booking card to pricing fetch
  const ref1 = bookingCardRef.value
  const ref2 = mobileBookingCardRef.value
  const active = ref1 || ref2
  if (active) {
    watch(() => [active.checkIn, active.checkOut] as const, ([ci, co]) => {
      pricingCheckIn.value = ci
      pricingCheckOut.value = co
    }, { immediate: true })
  }
}, { immediate: true })

const canFetchPricing = computed(() =>
  villa.value && pricingCheckIn.value && pricingCheckOut.value && pricingCheckOut.value > pricingCheckIn.value,
)

const { data: pricingRes, pending: pricingPending } = useFetch(
  () => `/api/pricing/${villa.value?.id}`,
  {
    query: { checkIn: pricingCheckIn, checkOut: pricingCheckOut },
    transform: (r: any) => r.data,
    default: () => null,
    immediate: false,
    watch: [[pricingCheckIn, pricingCheckOut]],
  },
)
watch(canFetchPricing, (v) => {
  if (v) {
    // useFetch will fetch when watch triggers
  }
})

const pricing = computed(() => pricingRes.value)

const { data: availabilityRes } = useFetch(
  () => `/api/availability/${villa.value?.id}`,
  {
    query: { checkIn: pricingCheckIn, checkOut: pricingCheckOut },
    transform: (r: any) => r.data,
    default: () => null,
    immediate: false,
    watch: [[pricingCheckIn, pricingCheckOut]],
  },
)
const availability = computed(() => availabilityRes.value)

// ---- Mobile sheet state ----
const mobileSheetOpen = ref(false)

function onBook() {
  // Wire to booking flow in Phase 5
  console.log('[book]', { villa: villa.value?.id, pricing: pricing.value })
}

// ---- SEO ----
useSeoMeta({
  title: () => villa.value ? `${villa.value.name} — ${villa.value.areaName} | ${$t('app.name')}` : $t('app.name'),
  description: () => villa.value?.summary || $t('app.description'),
  ogTitle: () => villa.value?.name,
  ogDescription: () => villa.value?.summary,
  ogType: 'website',
  ogImage: () => villa.value?.images?.[0]?.url,
})

// schema.org JSON-LD
useHead(() => ({
  script: schema.value
    ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(schema.value) }]
    : [],
}))

// hreflang alternates
useHead(() => ({
  link: [
    { rel: 'alternate', hreflang: 'id', href: `/villas/${slug.value}` },
    { rel: 'alternate', hreflang: 'en', href: `/en/villas/${slug.value}` },
  ],
}))
</script>
