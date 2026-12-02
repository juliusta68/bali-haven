<template>
  <div class="container-editorial py-12 lg:py-16">
    <!-- Stepper -->
    <BhStepper :current="1" />

    <div class="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
      <!-- Left: form -->
      <div>
        <BhSectionHeading
          :eyebrow="$t('booking.step1Eyebrow')"
          :title="$t('booking.step1Title')"
          :description="$t('booking.step1Desc')"
          :divider="false"
        />

        <!-- Date pickers -->
        <div class="mt-6 grid gap-4 sm:grid-cols-2">
          <UFormField :label="$t('search.checkInLabel')">
            <UInput
              v-model="form.checkIn"
              type="date"
              :min="today"
              icon="ph:calendar-blank-bold"
              class="w-full"
            />
          </UFormField>
          <UFormField :label="$t('search.checkOutLabel')">
            <UInput
              v-model="form.checkOut"
              type="date"
              :min="minCheckOut"
              icon="ph:calendar-x-bold"
              class="w-full"
            />
          </UFormField>
        </div>

        <!-- Guests -->
        <div class="mt-6">
          <p class="eyebrow !text-gold-600">{{ $t('search.guestsLabel') }}</p>
          <div class="mt-3 space-y-3">
            <GuestCounter
              v-model="form.adults"
              :label="$t('booking.adults')"
              :desc="$t('booking.adultsDesc')"
              :min="1"
              :max="20"
            />
            <GuestCounter
              v-model="form.children"
              :label="$t('booking.children')"
              :desc="$t('booking.childrenDesc')"
              :min="0"
              :max="20"
            />
            <GuestCounter
              v-model="form.infants"
              :label="$t('booking.infants')"
              :desc="$t('booking.infantsDesc')"
              :min="0"
              :max="10"
            />
          </div>
        </div>

        <!-- Notes -->
        <div class="mt-6">
          <UFormField :label="$t('booking.notesLabel')" :hint="$t('booking.optional')">
            <UTextarea
              v-model="flow.state.notes"
              :placeholder="$t('booking.notesPlaceholder')"
              :rows="3"
              class="w-full"
            />
          </UFormField>
        </div>

        <!-- CTA -->
        <div class="mt-8 flex items-center justify-between">
          <UButton
            color="neutral"
            variant="ghost"
            size="md"
            :label="$t('common.cancel')"
            icon="ph:arrow-left-bold"
            :to="localePath(`/villas/${villaSlug}`)"
          />
          <UButton
            color="primary"
            variant="solid"
            size="lg"
            :label="$t('booking.nextStep')"
            icon="ph:arrow-right-bold"
            trailing
            :disabled="!canProceed"
            @click="goToStep2"
          />
        </div>
      </div>

      <!-- Right: pricing preview -->
      <aside class="hidden lg:block">
        <div class="sticky top-24">
          <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
            <p class="eyebrow !text-gold-600">{{ $t('booking.priceSummary') }}</p>

            <div v-if="flow.pricingPending.value" class="mt-4 space-y-2">
              <USkeleton class="h-4 w-full" />
              <USkeleton class="h-4 w-3/4" />
              <USkeleton class="h-6 w-1/2" />
            </div>

            <div v-else-if="flow.pricing.value" class="mt-4 space-y-1.5 text-sm">
              <div class="flex justify-between">
                <span class="text-muted">{{ flow.pricing.value.nights }} {{ $t('villa.bedrooms').replace('kamar', 'malam') }}</span>
                <span>{{ formatIDR(flow.pricing.value.subtotalIdr) }}</span>
              </div>
              <div v-if="flow.pricing.value.extraGuestFeeIdr > 0" class="flex justify-between">
                <span class="text-muted">{{ $t('booking.extraGuests', { n: flow.pricing.value.extraGuests }) }}</span>
                <span>{{ formatIDR(flow.pricing.value.extraGuestFeeIdr) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">{{ $t('booking.cleaningFee') }}</span>
                <span>{{ formatIDR(flow.pricing.value.cleaningFeeIdr) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">{{ $t('booking.serviceFee') }}</span>
                <span>{{ formatIDR(flow.pricing.value.serviceFeeIdr) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-muted">PPN 10%</span>
                <span>{{ formatIDR(flow.pricing.value.taxIdr) }}</span>
              </div>
              <div class="flex justify-between border-t border-sand-200 pt-2 font-semibold">
                <span class="text-charcoal">{{ $t('booking.total') }}</span>
                <span class="font-serif text-lg text-jungle-800">{{ formatIDR(flow.pricing.value.totalIdr) }}</span>
              </div>
            </div>

            <div v-else class="mt-4 text-sm text-muted">
              {{ $t('booking.selectDatesForPrice') }}
            </div>

            <p class="mt-4 text-center text-[10px] text-muted">{{ $t('booking.noCharge') }}</p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

const villaSlug = computed(() => route.params.villaSlug as string)

// Fetch villa to get ID + name
const { locale } = useI18n()
const { data: villaData } = useFetch(() => `/api/villas/${villaSlug.value}`, {
  query: { locale },
  transform: (r: any) => r.data,
  default: () => null,
})

const flow = useBookingFlow(villaSlug.value)

// Sync villa ID to flow state
watchEffect(() => {
  if (villaData.value) {
    flow.state.villaId = villaData.value.id
    flow.state.villaName = villaData.value.name
  }
})

// Local form (synced to flow state)
const today = new Date().toISOString().slice(0, 10)
const form = reactive({
  checkIn: flow.state.checkIn || '',
  checkOut: flow.state.checkOut || '',
  adults: flow.state.adults || 2,
  children: flow.state.children || 0,
  infants: flow.state.infants || 0,
})

const minCheckOut = computed(() => {
  if (!form.checkIn) return today
  const d = new Date(form.checkIn)
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
})

const canProceed = computed(() =>
  form.checkIn && form.checkOut && form.checkOut > form.checkIn && form.adults >= 1,
)

// Auto-fetch pricing when dates change
watch([() => form.checkIn, () => form.checkOut, () => form.adults, () => form.children], () => {
  if (canProceed.value && flow.canFetchPricing.value) {
    flow.refreshPricing()
  }
})

function goToStep2() {
  flow.setStep1({
    checkIn: form.checkIn,
    checkOut: form.checkOut,
    adults: form.adults,
    children: form.children,
    infants: form.infants,
  })
  navigateTo(localePath(`/booking/${villaSlug.value}/guest`))
}

useSeoMeta({
  title: () => `${$t('booking.step1Title')} — ${flow.state.villaName || villaSlug.value}`,
})
</script>
