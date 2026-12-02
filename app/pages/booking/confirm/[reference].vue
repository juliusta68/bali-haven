<template>
  <div class="container-editorial py-16 lg:py-24">
    <!-- Loading -->
    <div v-if="pending" class="text-center">
      <UIcon name="ph:spinner-bold" class="size-8 animate-spin text-jungle-600" />
      <p class="mt-4 text-muted">{{ $t('common.loading') }}</p>
    </div>

    <!-- Error -->
    <BhErrorState
      v-else-if="error || !booking"
      :title="$t('error.genericTitle')"
      :description="String(error || $t('error.genericDescription'))"
      :retry="true"
      @retry="refresh()"
    />

    <!-- Confirmed -->
    <div v-else-if="booking.status === 'confirmed'" class="mx-auto max-w-2xl text-center">
      <div class="flex size-20 items-center justify-center rounded-full bg-jungle-50 text-jungle-600">
        <UIcon name="ph:check-circle-bold" class="size-12" />
      </div>
      <p class="mt-6 eyebrow !text-gold-600">{{ $t('booking.confirmedEyebrow') }}</p>
      <h1 class="mt-2 font-serif text-4xl text-jungle-900">{{ $t('booking.confirmedTitle') }}</h1>
      <p class="mt-4 text-base text-muted">{{ $t('booking.confirmedDesc') }}</p>
      <p class="mt-4 font-mono text-lg text-charcoal">{{ booking.reference }}</p>

      <!-- Booking summary card -->
      <div class="mt-8 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 text-left">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <p class="eyebrow !text-gold-600">{{ $t('booking.villaLabel') }}</p>
            <p class="mt-1 font-serif text-lg text-charcoal">{{ booking.villa.name }}</p>
            <p class="text-sm text-muted">{{ booking.villa.areaName }}</p>
          </div>
          <div>
            <p class="eyebrow !text-gold-600">{{ $t('search.checkInLabel') }}</p>
            <p class="mt-1 text-charcoal">{{ booking.checkIn }}</p>
          </div>
          <div>
            <p class="eyebrow !text-gold-600">{{ $t('search.checkOutLabel') }}</p>
            <p class="mt-1 text-charcoal">{{ booking.checkOut }}</p>
          </div>
          <div>
            <p class="eyebrow !text-gold-600">{{ $t('search.guestsLabel') }}</p>
            <p class="mt-1 text-charcoal">{{ booking.adults }} {{ $t('booking.adults').toLowerCase() }}<span v-if="booking.children > 0">, {{ booking.children }} {{ $t('booking.children').toLowerCase() }}</span></p>
          </div>
        </div>
        <USeparator class="my-4" />
        <div class="flex items-baseline justify-between">
          <span class="text-charcoal">{{ $t('booking.total') }}</span>
          <span class="font-serif text-2xl text-jungle-800">{{ formatIDR(booking.pricing.totalIdr) }}</span>
        </div>
      </div>

      <!-- Email hint -->
      <UAlert
        class="mt-6 text-left"
        color="info"
        variant="soft"
        icon="ph:envelope-bold"
        :title="$t('booking.emailSentTitle')"
        :description="$t('booking.emailSentDesc', { email: booking.guest.email })"
      />

      <!-- Actions -->
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <UButton
          color="primary"
          variant="solid"
          size="lg"
          :label="$t('booking.viewBooking')"
          icon="ph:eye-bold"
          :to="localePath(`/booking/${bookingReference}`)"
        />
        <UButton
          color="neutral"
          variant="outline"
          size="lg"
          :label="$t('nav.home')"
          :to="localePath('/')"
        />
      </div>
    </div>

    <!-- Pending (waiting payment) -->
    <div v-else-if="booking.status === 'pending'" class="mx-auto max-w-2xl text-center">
      <div class="flex size-20 items-center justify-center rounded-full bg-gold-100 text-gold-600">
        <UIcon name="ph:clock-bold" class="size-12" />
      </div>
      <h1 class="mt-6 font-serif text-3xl text-jungle-900">{{ $t('booking.pendingTitle') }}</h1>
      <p class="mt-4 text-muted">{{ $t('booking.pendingDesc') }}</p>
      <p class="mt-2 font-mono text-charcoal">{{ booking.reference }}</p>
      <p v-if="booking.expiresAt" class="mt-2 text-sm text-muted">
        {{ $t('booking.expiresIn') }}: {{ formatCountdown(booking.expiresAt) }}
      </p>

      <UButton
        class="mt-8"
        color="primary"
        variant="solid"
        size="lg"
        :label="$t('booking.payNow')"
        icon="ph:credit-card-bold"
        @click="retryPayment"
      />
    </div>

    <!-- Cancelled / expired / failed -->
    <div v-else class="mx-auto max-w-2xl text-center">
      <div class="flex size-20 items-center justify-center rounded-full bg-red-50 text-red-500">
        <UIcon name="ph:x-circle-bold" class="size-12" />
      </div>
      <h1 class="mt-6 font-serif text-3xl text-jungle-900">{{ $t('booking.cancelledTitle') }}</h1>
      <p class="mt-4 text-muted">{{ $t('booking.cancelledDesc') }}</p>
      <p class="mt-2 font-mono text-charcoal">{{ booking.reference }}</p>

      <UButton
        class="mt-8"
        color="primary"
        variant="solid"
        size="lg"
        :label="$t('home.ctaBrowse')"
        icon="ph:arrow-right-bold"
        trailing
        :to="localePath('/villas')"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { locale } = useI18n()

const bookingReference = computed(() => route.params.reference as string)

const { data: res, pending, error, refresh } = useFetch(
  () => `/api/bookings/${bookingReference.value}`,
  {
    query: { locale },
    transform: (r: any) => r,
    default: () => null,
  },
)

const booking = computed(() => res.value?.data)

async function retryPayment() {
  if (!booking.value) return
  try {
    const payRes = await $fetch(`/api/bookings/${bookingReference.value}/pay`, {
      method: 'POST',
    }) as any
    if (payRes.ok) {
      if (payRes.data.mockMode) {
        navigateTo(localePath(`/booking/confirm/${bookingReference.value}`))
      } else {
        window.location.href = payRes.data.redirectUrl
      }
    }
  } catch (e) {
    alert((e as Error).message)
  }
}

function formatCountdown(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return '—'
  const m = Math.floor(ms / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return `${m}:${String(s).padStart(2, '0')}`
}

useSeoMeta({ title: () => `${$t('booking.confirmedTitle')} — Bali Haven` })
</script>
