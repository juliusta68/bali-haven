<template>
  <div class="container-editorial py-16 lg:py-24">
    <!-- Loading -->
    <div v-if="pending" class="text-center">
      <UIcon name="ph:spinner-bold" class="size-8 animate-spin text-jungle-600" />
    </div>

    <!-- Expired token -->
    <BhErrorState
      v-else-if="errorData?.code === 'token_expired'"
      :title="$t('booking.linkExpiredTitle')"
      :description="$t('booking.linkExpiredDesc')"
      icon="ph:clock-bold"
    />

    <!-- Not found -->
    <BhErrorState
      v-else-if="!booking"
      :title="$t('error.notFoundTitle')"
      :description="$t('error.notFoundDescription')"
    />

    <!-- Booking detail via magic link -->
    <div v-else class="mx-auto max-w-3xl">
      <div class="text-center">
        <p class="eyebrow !text-gold-600">{{ $t('booking.yourBooking') }}</p>
        <h1 class="mt-2 font-serif text-3xl text-jungle-900">{{ booking.villa.name }}</h1>
        <p class="mt-2 text-muted">{{ booking.villa.areaName }}</p>
        <p class="mt-1 font-mono text-sm text-charcoal">{{ booking.reference }}</p>
      </div>

      <!-- Status badge -->
      <div class="mt-6 flex justify-center">
        <UBadge
          :color="statusColor"
          :variant="'solid'"
          :label="$t(`booking.status.${booking.status}`)"
          class="!text-sm !px-4 !py-1.5"
        />
      </div>

      <!-- Details grid -->
      <div class="mt-8 grid gap-4 sm:grid-cols-2">
        <div class="rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4">
          <p class="eyebrow !text-gold-600 !text-[10px]">{{ $t('search.checkInLabel') }}</p>
          <p class="mt-1 font-serif text-lg text-charcoal">{{ booking.checkIn }}</p>
        </div>
        <div class="rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4">
          <p class="eyebrow !text-gold-600 !text-[10px]">{{ $t('search.checkOutLabel') }}</p>
          <p class="mt-1 font-serif text-lg text-charcoal">{{ booking.checkOut }}</p>
        </div>
        <div class="rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4">
          <p class="eyebrow !text-gold-600 !text-[10px]">{{ $t('search.guestsLabel') }}</p>
          <p class="mt-1 text-charcoal-soft">{{ booking.adults }} {{ $t('booking.adults').toLowerCase() }}<span v-if="booking.children > 0">, {{ booking.children }} {{ $t('booking.children').toLowerCase() }}</span></p>
        </div>
        <div class="rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4">
          <p class="eyebrow !text-gold-600 !text-[10px]">{{ $t('booking.guestName') }}</p>
          <p class="mt-1 text-charcoal-soft">{{ booking.guest.name }}</p>
        </div>
      </div>

      <!-- Pricing -->
      <div class="mt-6 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
        <p class="eyebrow !text-gold-600">{{ $t('booking.priceSummary') }}</p>
        <div class="mt-3 space-y-1.5 text-sm">
          <div class="flex justify-between"><span class="text-muted">{{ $t('booking.subtotal', { n: booking.nights }) }}</span><span>{{ formatIDR(booking.pricing.subtotalIdr) }}</span></div>
          <div v-if="booking.pricing.extraGuestFeeIdr > 0" class="flex justify-between"><span class="text-muted">{{ $t('booking.extraGuestFee') }}</span><span>{{ formatIDR(booking.pricing.extraGuestFeeIdr) }}</span></div>
          <div class="flex justify-between"><span class="text-muted">{{ $t('booking.cleaningFee') }}</span><span>{{ formatIDR(booking.pricing.cleaningFeeIdr) }}</span></div>
          <div class="flex justify-between"><span class="text-muted">{{ $t('booking.serviceFee') }}</span><span>{{ formatIDR(booking.pricing.serviceFeeIdr) }}</span></div>
          <div class="flex justify-between"><span class="text-muted">PPN 10%</span><span>{{ formatIDR(booking.pricing.taxIdr) }}</span></div>
          <div class="flex justify-between border-t border-sand-200 pt-2 font-semibold">
            <span class="text-charcoal">{{ $t('booking.total') }}</span>
            <span class="font-serif text-xl text-jungle-800">{{ formatIDR(booking.pricing.totalIdr) }}</span>
          </div>
        </div>
      </div>

      <!-- Notes -->
      <div v-if="booking.notes" class="mt-4 rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4">
        <p class="eyebrow !text-gold-600 !text-[10px]">{{ $t('booking.notesLabel') }}</p>
        <p class="mt-2 text-sm text-charcoal-soft">{{ booking.notes }}</p>
      </div>

      <!-- CTA -->
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <UButton
          color="neutral"
          variant="outline"
          size="md"
          :label="$t('nav.home')"
          :to="localePath('/')"
        />
        <UButton
          v-if="booking.status === 'pending'"
          color="primary"
          variant="solid"
          size="md"
          :label="$t('booking.payNow')"
          icon="ph:credit-card-bold"
          :to="localePath(`/booking/confirm/${booking.reference}`)"
        />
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

const token = computed(() => route.params.token as string)

const { data: res, pending, error } = useFetch(
  () => `/api/bookings/by-token/${token.value}`,
  {
    query: { locale },
    transform: (r: any) => r,
    default: () => null,
  },
)

const booking = computed(() => res.value?.data)
const errorData = computed(() => (error.value as any)?.data || (res.value as any)?.error)

const statusColor = computed(() => {
  const s = booking.value?.status
  if (s === 'confirmed') return 'jungle'
  if (s === 'pending') return 'gold'
  if (s === 'completed') return 'jungle'
  return 'red'
})

useSeoMeta({ title: () => `${$t('booking.yourBooking')} — Bali Haven` })
</script>
