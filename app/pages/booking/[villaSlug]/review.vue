<template>
  <div class="container-editorial py-12 lg:py-16">
    <BhStepper :current="3" />

    <div class="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
      <!-- Left: review details -->
      <div>
        <BhSectionHeading
          :eyebrow="$t('booking.step3Eyebrow')"
          :title="$t('booking.step3Title')"
          :description="$t('booking.step3Desc')"
          :divider="false"
        />

        <!-- Dates & guests -->
        <div class="mt-6 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <p class="eyebrow !text-gold-600">{{ $t('search.checkInLabel') }}</p>
              <p class="mt-1 font-serif text-lg text-charcoal">{{ flow.state.checkIn }}</p>
            </div>
            <div>
              <p class="eyebrow !text-gold-600">{{ $t('search.checkOutLabel') }}</p>
              <p class="mt-1 font-serif text-lg text-charcoal">{{ flow.state.checkOut }}</p>
            </div>
            <div>
              <p class="eyebrow !text-gold-600">{{ $t('search.guestsLabel') }}</p>
              <p class="mt-1 text-sm text-charcoal-soft">
                {{ flow.state.adults }} {{ $t('booking.adults').toLowerCase() }}
                <span v-if="flow.state.children > 0">, {{ flow.state.children }} {{ $t('booking.children').toLowerCase() }}</span>
                <span v-if="flow.state.infants > 0">, {{ flow.state.infants }} {{ $t('booking.infants').toLowerCase() }}</span>
              </p>
            </div>
            <div>
              <p class="eyebrow !text-gold-600">{{ $t('villa.bedrooms').replace('kamar', 'Malam') }}</p>
              <p class="mt-1 font-serif text-lg text-charcoal">{{ nights }}</p>
            </div>
          </div>
        </div>

        <!-- Guest data -->
        <div class="mt-4 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <p class="eyebrow !text-gold-600">{{ $t('booking.guestData') }}</p>
          <div class="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
            <div>
              <p class="text-muted">{{ $t('booking.guestName') }}</p>
              <p class="text-charcoal">{{ flow.state.guest.name }}</p>
            </div>
            <div>
              <p class="text-muted">{{ $t('booking.email') }}</p>
              <p class="text-charcoal">{{ flow.state.guest.email }}</p>
            </div>
            <div>
              <p class="text-muted">{{ $t('booking.phone') }}</p>
              <p class="text-charcoal">{{ flow.state.guest.phone }}</p>
            </div>
            <div v-if="flow.state.guest.country">
              <p class="text-muted">{{ $t('booking.country') }}</p>
              <p class="text-charcoal">{{ flow.state.guest.country }}</p>
            </div>
          </div>
          <UButton
            class="mt-4"
            color="neutral"
            variant="ghost"
            size="sm"
            :label="$t('booking.editGuestData')"
            icon="ph:pencil-bold"
            :to="localePath(`/booking/${villaSlug}/guest`)"
          />
        </div>

        <!-- Notes -->
        <div v-if="flow.state.notes" class="mt-4 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <p class="eyebrow !text-gold-600">{{ $t('booking.notesLabel') }}</p>
          <p class="mt-2 text-sm text-charcoal-soft">{{ flow.state.notes }}</p>
        </div>
      </div>

      <!-- Right: pricing + pay CTA -->
      <aside class="hidden lg:block">
        <div class="sticky top-24">
          <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5 shadow-[var(--shadow-md)]">
            <p class="eyebrow !text-gold-600">{{ $t('booking.priceSummary') }}</p>

            <div v-if="flow.pricingPending.value" class="mt-4 space-y-2">
              <USkeleton class="h-4 w-full" />
              <USkeleton class="h-4 w-3/4" />
              <USkeleton class="h-8 w-1/2" />
            </div>

            <div v-else-if="flow.pricing.value" class="mt-4 space-y-1.5 text-sm">
              <div class="flex justify-between">
                <span class="text-muted">{{ flow.pricing.value.nights }} malam</span>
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
                <span class="font-serif text-xl text-jungle-800">{{ formatIDR(flow.pricing.value.totalIdr) }}</span>
              </div>
            </div>

            <USeparator class="my-4" />

            <UButton
              color="primary"
              variant="solid"
              size="lg"
              :label="$t('booking.payNow')"
              icon="ph:credit-card-bold"
              class="w-full"
              :loading="creatingBooking"
              @click="createBookingAndPay"
            />

            <p class="mt-3 text-center text-[10px] text-muted">{{ $t('booking.securePayment') }}</p>
          </div>
        </div>
      </aside>

      <!-- Mobile pay button (sticky bottom) -->
      <div class="lg:hidden">
        <div class="sticky bottom-0 z-30 -mx-4 border-t border-sand-200 bg-ivory-soft px-4 py-3">
          <div class="flex items-center justify-between">
            <div v-if="flow.pricing.value">
              <p class="font-serif text-lg text-jungle-800">{{ formatIDR(flow.pricing.value.totalIdr) }}</p>
              <p class="text-xs text-muted">{{ $t('booking.total') }}</p>
            </div>
            <UButton
              color="primary"
              variant="solid"
              size="md"
              :label="$t('booking.payNow')"
              icon="ph:credit-card-bold"
              :loading="creatingBooking"
              @click="createBookingAndPay"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

const villaSlug = computed(() => route.params.villaSlug as string)
const flow = useBookingFlow(villaSlug.value)

const nights = computed(() => flow.pricing.value?.nights || 0)

const creatingBooking = ref(false)
const bookingResult = ref<any>(null)

async function createBookingAndPay() {
  if (!flow.pricing.value) return
  creatingBooking.value = true

  try {
    // Step 1: Create the booking
    const createRes = await $fetch('/api/bookings', {
      method: 'POST',
      body: {
        villaId: flow.state.villaId,
        checkIn: flow.state.checkIn,
        checkOut: flow.state.checkOut,
        adults: flow.state.adults,
        children: flow.state.children,
        infants: flow.state.infants,
        guest: flow.state.guest,
        notes: flow.state.notes,
      },
    }) as any

    if (!createRes.ok) {
      throw new Error(createRes.error?.message || 'Failed to create booking')
    }

    const reference = createRes.data.reference

    // Step 2: Initiate payment
    const payRes = await $fetch(`/api/bookings/${reference}/pay`, {
      method: 'POST',
    }) as any

    if (!payRes.ok) {
      throw new Error(payRes.error?.message || 'Failed to initiate payment')
    }

    // Step 3: Redirect to Midtrans Snap
    if (payRes.data.mockMode) {
      // Dev mode without Midtrans configured
      navigateTo(localePath(`/booking/confirm/${reference}`))
    } else {
      // Production: redirect to Snap redirect_url
      window.location.href = payRes.data.redirectUrl
    }
  } catch (e) {
    console.error('[booking] Failed:', e)
    // Could show error toast here
    alert((e as Error).message)
  } finally {
    creatingBooking.value = false
  }
}

useSeoMeta({ title: () => `${$t('booking.step3Title')} — Bali Haven` })
</script>
