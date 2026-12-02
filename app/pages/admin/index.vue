<template>
  <div>
    <h1 class="font-serif text-2xl text-jungle-900">{{ $t('admin.dashboard') }}</h1>
    <p class="mt-1 text-sm text-muted">{{ $t('admin.dashboardDesc') }} · {{ data?.stats.today }}</p>

    <!-- Stats grid -->
    <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        :label="$t('admin.villaCount')"
        :value="String(data?.stats.villaCount ?? 0)"
        icon="ph:house-bold"
      />
      <StatCard
        :label="$t('admin.bookingsThisMonth')"
        :value="String(data?.stats.bookingCountThisMonth ?? 0)"
        icon="ph:calendar-check-bold"
      />
      <StatCard
        :label="$t('admin.revenueThisMonth')"
        :value="formatIDR(data?.stats.revenueThisMonthIdr ?? 0)"
        icon="ph:currency-circle-dollar-bold"
      />
      <StatCard
        :label="$t('admin.occupancy')"
        :value="`${data?.stats.occupancyRate ?? 0}%`"
        icon="ph:chart-line-up-bold"
        :hint="`${data?.stats.bookedNights ?? 0}/${data?.stats.totalVillaNights ?? 0} malam`"
      />
    </div>

    <!-- Today's check-in/out -->
    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-4">
        <p class="eyebrow !text-gold-600">{{ $t('admin.todayCheckIns') }}</p>
        <div v-if="data?.todayCheckIns.length" class="mt-3 space-y-2">
          <div v-for="b in data.todayCheckIns" :key="b.id" class="flex items-center justify-between rounded-[var(--radius-sm)] bg-ivory px-3 py-2">
            <span class="font-mono text-sm text-charcoal">{{ b.reference }}</span>
            <UButton size="xs" variant="ghost" :to="localePath(`/admin/bookings/${b.id}`)" icon="ph:eye-bold" class="!min-h-9" />
          </div>
        </div>
        <p v-else class="mt-3 text-sm text-muted">{{ $t('admin.noneToday') }}</p>
      </div>

      <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-4">
        <p class="eyebrow !text-gold-600">{{ $t('admin.todayCheckOuts') }}</p>
        <div v-if="data?.todayCheckOuts.length" class="mt-3 space-y-2">
          <div v-for="b in data.todayCheckOuts" :key="b.id" class="flex items-center justify-between rounded-[var(--radius-sm)] bg-ivory px-3 py-2">
            <span class="font-mono text-sm text-charcoal">{{ b.reference }}</span>
            <UButton size="xs" variant="ghost" :to="localePath(`/admin/bookings/${b.id}`)" icon="ph:eye-bold" class="!min-h-9" />
          </div>
        </div>
        <p v-else class="mt-3 text-sm text-muted">{{ $t('admin.noneToday') }}</p>
      </div>
    </div>

    <!-- Recent bookings -->
    <div class="mt-6 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft">
      <div class="flex items-center justify-between border-b border-sand-200 px-4 py-3">
        <p class="eyebrow !text-gold-600">{{ $t('admin.recentBookings') }}</p>
        <UButton size="xs" variant="ghost" :label="$t('admin.viewAll')" :to="localePath('/admin/bookings')" icon="ph:arrow-right-bold" trailing class="!min-h-9" />
      </div>
      <table class="w-full text-sm">
        <thead class="bg-ivory text-left text-xs uppercase tracking-wider text-muted">
          <tr>
            <th class="px-4 py-2 font-semibold">{{ $t('admin.reference') }}</th>
            <th class="px-4 py-2 font-semibold">{{ $t('admin.checkIn') }}</th>
            <th class="px-4 py-2 font-semibold">{{ $t('admin.checkOut') }}</th>
            <th class="px-4 py-2 text-right font-semibold">{{ $t('admin.total') }}</th>
            <th class="px-4 py-2 font-semibold">{{ $t('admin.status') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in data?.recentBookings" :key="b.id" class="border-t border-sand-100 hover:bg-ivory">
            <td class="px-4 py-2.5 font-mono text-xs text-charcoal">
              <NuxtLink :to="localePath(`/admin/bookings/${b.id}`)" class="hover:text-jungle-700">{{ b.reference }}</NuxtLink>
            </td>
            <td class="px-4 py-2.5 text-charcoal-soft">{{ b.checkIn }}</td>
            <td class="px-4 py-2.5 text-charcoal-soft">{{ b.checkOut }}</td>
            <td class="px-4 py-2.5 text-right font-medium text-jungle-800">{{ formatIDR(b.totalIdr) }}</td>
            <td class="px-4 py-2.5">
              <UBadge :color="statusColor(b.status)" variant="soft" :label="$t(`admin.status.${b.status}`)" />
            </td>
          </tr>
          <tr v-if="!data?.recentBookings.length">
            <td colspan="5" class="px-4 py-8 text-center text-muted">{{ $t('admin.noBookings') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const { data, refresh } = useFetch('/api/admin/dashboard', { transform: (r: any) => r.data })

function statusColor(status: string) {
  if (status === 'confirmed') return 'jungle'
  if (status === 'pending') return 'gold'
  if (status === 'completed') return 'jungle'
  return 'red'
}

useSeoMeta({ title: () => `${$t('admin.dashboard')} — Admin` })
</script>
