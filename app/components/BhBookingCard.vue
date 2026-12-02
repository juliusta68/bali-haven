<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5 shadow-[var(--shadow-md)]" data-testid="bh-bookingcard">
    <!-- Price header -->
    <div class="flex items-baseline justify-between">
      <div>
        <span class="font-serif text-2xl text-jungle-800">{{ formatIDR(villa.basePriceIdr) }}</span>
        <span class="text-sm text-muted"> / {{ $t('common.perNight').replace('/', '').trim() }}</span>
      </div>
      <UBadge v-if="villa.featured" color="gold" variant="solid" :label="$t('villa.featured')" />
    </div>

    <!-- Date + guests form -->
    <div class="mt-4 space-y-3">
      <div class="grid grid-cols-2 gap-2">
        <UFormField :label="$t('search.checkInLabel')" :ui="{ label: '!text-[10px] !uppercase !tracking-wider !text-gold-600 !mb-1' }">
          <UInput
            v-model="checkIn"
            type="date"
            :min="today"
            icon="ph:calendar-blank-bold"
            class="w-full"
          />
        </UFormField>
        <UFormField :label="$t('search.checkOutLabel')" :ui="{ label: '!text-[10px] !uppercase !tracking-wider !text-gold-600 !mb-1' }">
          <UInput
            v-model="checkOut"
            type="date"
            :min="minCheckOut"
            icon="ph:calendar-x-bold"
            class="w-full"
          />
        </UFormField>
      </div>

      <UFormField :label="$t('search.guestsLabel')" :ui="{ label: '!text-[10px] !uppercase !tracking-wider !text-gold-600 !mb-1' }">
        <USelectMenu
          v-model="guests"
          :items="guestOptions"
          icon="ph:users-bold"
          class="w-full"
        />
      </UFormField>
    </div>

    <!-- Pricing breakdown -->
    <div v-if="pricing" class="mt-4 space-y-1.5 border-t border-sand-200 pt-4">
      <div v-for="night in pricing.perNight.slice(0, 3)" :key="night.date" class="flex justify-between text-xs">
        <span class="text-muted">{{ night.date }} · {{ night.rateName }}</span>
        <span class="text-charcoal-soft">{{ formatIDR(night.priceIdr) }}</span>
      </div>
      <div v-if="pricing.perNight.length > 3" class="text-[10px] text-muted italic">
        + {{ pricing.perNight.length - 3 }} malam lainnya
      </div>
      <div class="flex justify-between text-xs">
        <span class="text-muted">{{ $t('booking.subtotal', pricing.nights) }}</span>
        <span>{{ formatIDR(pricing.subtotalIdr) }}</span>
      </div>
      <div class="flex justify-between text-xs">
        <span class="text-muted">{{ $t('booking.cleaningFee') }}</span>
        <span>{{ formatIDR(pricing.cleaningFeeIdr) }}</span>
      </div>
      <div class="flex justify-between text-xs">
        <span class="text-muted">{{ $t('booking.serviceFee') }}</span>
        <span>{{ formatIDR(pricing.serviceFeeIdr) }}</span>
      </div>
      <div class="flex justify-between border-t border-sand-200 pt-2 font-semibold">
        <span class="text-charcoal">{{ $t('booking.total') }}</span>
        <span class="font-serif text-lg text-jungle-800">{{ formatIDR(pricing.totalIdr) }}</span>
      </div>
      <p v-if="!pricing.minNightsMet" class="text-xs text-red-600">
        {{ $t('booking.minNightsNotMet') }}
      </p>
    </div>

    <!-- Loading pricing -->
    <div v-else-if="pricingPending" class="mt-4 space-y-2 border-t border-sand-200 pt-4">
      <USkeleton class="h-3 w-full" />
      <USkeleton class="h-3 w-3/4" />
      <USkeleton class="h-6 w-1/2" />
    </div>

    <!-- Availability message -->
    <div v-if="availabilityChecked" class="mt-3 rounded-[var(--radius-sm)] p-2 text-xs" :class="availabilityClass">
      <UIcon :name="availabilityIcon" class="size-4 inline" />
      {{ availabilityMessage }}
    </div>

    <!-- CTA -->
    <UButton
      class="mt-4 w-full"
      color="primary"
      variant="solid"
      size="lg"
      :label="$t('booking.cta')"
      icon="ph:arrow-right-bold"
      trailing
      :disabled="!canBook"
      @click="$emit('book')"
    />

    <p class="mt-3 text-center text-[10px] text-muted">
      {{ $t('booking.noCharge') }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()

interface VillaInfo {
  id: string
  slug: string
  basePriceIdr: number
  currency: string
  minNights: number
  featured: boolean
}

const props = defineProps<{
  villa: VillaInfo
  pricing: any | null
  pricingPending: boolean
  availability: any | null
}>()

const emit = defineEmits<{ book: [] }>()

// ---- Local form state ----
const today = new Date().toISOString().slice(0, 10)
const checkIn = ref('')
const checkOut = ref('')
const guests = ref('2')

const minCheckOut = computed(() => {
  if (!checkIn.value) return today
  const d = new Date(checkIn.value)
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
})

const canBook = computed(() => checkIn.value && checkOut.value && props.pricing?.minNightsMet)

const guestOptions = computed(() => [
  { label: $t('search.guests1'), value: '1' },
  { label: $t('search.guests2'), value: '2' },
  { label: $t('search.guests4'), value: '4' },
  { label: $t('search.guests6'), value: '6' },
  { label: $t('search.guests8'), value: '8' },
  { label: $t('search.guests10plus'), value: '10' },
])

const availabilityChecked = computed(() => props.availability !== null)
const availabilityClass = computed(() =>
  props.availability?.available ? 'bg-jungle-50 text-jungle-700' : 'bg-red-50 text-red-700',
)
const availabilityIcon = computed(() =>
  props.availability?.available ? 'ph:check-circle-bold' : 'ph:x-circle-bold',
)
const availabilityMessage = computed(() =>
  props.availability?.available ? $t('booking.available') : $t('booking.notAvailable'),
)

// Expose dates for parent to fetch pricing/availability
defineExpose({ checkIn, checkOut, guests })
</script>
