<template>
  <div v-if="pending">
    <USkeleton class="h-8 w-64" />
    <USkeleton class="mt-4 h-96 w-full rounded-[var(--radius-lg)]" />
  </div>

  <div v-else-if="error || !booking">
    <BhErrorState :title="$t('error.notFoundTitle')" :description="String(error)" />
  </div>

  <div v-else>
    <!-- Header -->
    <div class="flex items-center gap-3">
      <UButton color="neutral" variant="ghost" size="sm" icon="ph:arrow-left-bold" :to="localePath('/admin/bookings')" class="!min-h-11" />
      <div>
        <h1 class="font-serif text-2xl text-jungle-900">{{ booking.reference }}</h1>
        <p class="font-mono text-xs text-muted">{{ booking.id }}</p>
      </div>
    </div>

    <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
      <!-- Main detail -->
      <div class="space-y-4">
        <!-- Guest + stay info -->
        <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <p class="eyebrow !text-gold-600">{{ $t('admin.bookingDetail') }}</p>
          <div class="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <p class="text-xs text-muted">{{ $t('admin.guest') }}</p>
              <p class="text-charcoal">{{ booking.guest.name }}</p>
              <p class="text-sm text-muted">{{ booking.guest.email }}</p>
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.villaName') }}</p>
              <p class="text-charcoal">{{ booking.villa.name }}</p>
              <p class="text-sm text-muted">{{ booking.villa.areaName }}</p>
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.checkIn') }}</p>
              <p class="text-charcoal">{{ booking.checkIn }}</p>
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.checkOut') }}</p>
              <p class="text-charcoal">{{ booking.checkOut }}</p>
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.guests') }}</p>
              <p class="text-charcoal">{{ booking.adults }} {{ $t('booking.adults').toLowerCase() }}<span v-if="booking.children > 0">, {{ booking.children }} {{ $t('booking.children').toLowerCase() }}</span></p>
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.createdAt') }}</p>
              <p class="text-charcoal">{{ new Date(booking.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Makassar' }) }}</p>
            </div>
          </div>
          <div v-if="booking.notes" class="mt-4 border-t border-sand-200 pt-3">
            <p class="text-xs text-muted">{{ $t('admin.notes') }}</p>
            <p class="mt-1 text-sm text-charcoal-soft">{{ booking.notes }}</p>
          </div>
        </div>

        <!-- Pricing breakdown -->
        <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <p class="eyebrow !text-gold-600">{{ $t('admin.pricing') }}</p>
          <div class="mt-3 space-y-1.5 text-sm">
            <div class="flex justify-between"><span class="text-muted">{{ $t('admin.subtotal') }}</span><span>{{ formatIDR(booking.pricing.subtotalIdr) }}</span></div>
            <div v-if="booking.pricing.extraGuestFeeIdr > 0" class="flex justify-between"><span class="text-muted">{{ $t('admin.extraGuestFee') }}</span><span>{{ formatIDR(booking.pricing.extraGuestFeeIdr) }}</span></div>
            <div class="flex justify-between"><span class="text-muted">{{ $t('admin.cleaningFee') }}</span><span>{{ formatIDR(booking.pricing.cleaningFeeIdr) }}</span></div>
            <div class="flex justify-between"><span class="text-muted">{{ $t('admin.serviceFee') }}</span><span>{{ formatIDR(booking.pricing.serviceFeeIdr) }}</span></div>
            <div class="flex justify-between"><span class="text-muted">PPN 10%</span><span>{{ formatIDR(booking.pricing.taxIdr) }}</span></div>
            <div class="flex justify-between border-t border-sand-200 pt-2 font-semibold">
              <span class="text-charcoal">{{ $t('admin.total') }}</span>
              <span class="font-serif text-lg text-jungle-800">{{ formatIDR(booking.pricing.totalIdr) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar: status change -->
      <aside>
        <div class="sticky top-6 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
          <p class="eyebrow !text-gold-600">{{ $t('admin.status') }}</p>
          <div class="mt-3 space-y-3">
            <div>
              <p class="text-xs text-muted">{{ $t('admin.bookingStatus') }}</p>
              <UBadge :color="statusColor(booking.status)" variant="solid" :label="$t(`admin.status.${booking.status}`)" class="mt-1" />
            </div>
            <div>
              <p class="text-xs text-muted">{{ $t('admin.paymentStatus') }}</p>
              <UBadge :color="booking.paymentStatus === 'paid' ? 'jungle' : booking.paymentStatus === 'pending' ? 'gold' : 'red'" variant="soft" :label="booking.paymentStatus" class="mt-1" />
            </div>
          </div>

          <USeparator class="my-4" />

          <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('admin.changeStatus') }}</p>
          <div class="mt-2 space-y-1">
            <button
              v-for="s in availableTransitions"
              :key="s"
              class="flex w-full min-h-11 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm text-charcoal-soft transition-colors hover:bg-ivory-deep"
              @click="changeStatus(s)"
            >
              <UIcon name="ph:arrow-right-bold" class="size-4 text-jungle-600" />
              {{ $t(`admin.status.${s}`) }}
            </button>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const id = computed(() => route.params.id as string)

const { data: booking, pending, error, refresh } = useFetch(() => `/api/admin/bookings/${id.value}`, {
  query: { locale },
  transform: (r: any) => r.data,
})

const availableTransitions = computed(() => {
  const s = booking.value?.status
  if (!s) return []
  if (s === 'pending') return ['confirmed', 'cancelled']
  if (s === 'confirmed') return ['completed', 'cancelled']
  return []
})

function statusColor(status: string) {
  if (status === 'confirmed') return 'jungle'
  if (status === 'pending') return 'gold'
  if (status === 'completed') return 'jungle'
  return 'red'
}

async function changeStatus(newStatus: string) {
  if (!confirm(`Change status to ${newStatus}?`)) return
  try {
    await $fetch(`/api/admin/bookings/${id.value}`, { method: 'PUT', body: { status: newStatus } })
    await refresh()
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed')
  }
}

useSeoMeta({ title: () => `${booking.value?.reference || 'Booking'} — Admin` })
</script>
