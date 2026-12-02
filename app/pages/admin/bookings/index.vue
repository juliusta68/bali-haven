<template>
  <div>
    <h1 class="font-serif text-2xl text-jungle-900">{{ $t('admin.bookings') }}</h1>

    <!-- Filter bar -->
    <div class="mt-4 flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-3">
      <span class="text-sm text-muted">{{ $t('admin.status') }}:</span>
      <div class="flex flex-wrap gap-1">
        <button
          v-for="s in statusFilters"
          :key="s.value"
          class="min-h-9 rounded-[var(--radius-sm)] px-3 py-1 text-sm transition-colors"
          :class="filter.status === s.value ? 'bg-jungle-700 text-ivory' : 'text-charcoal-soft hover:bg-ivory-deep'"
          @click="setStatus(s.value)"
        >
          {{ $t(s.label) }}
        </button>
      </div>
      <span class="ml-auto text-sm text-muted">{{ data?.total ?? 0 }} {{ $t('admin.bookingsCount') }}</span>
    </div>

    <!-- Bookings table -->
    <div class="mt-4 overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft">
      <table class="w-full text-sm">
        <thead class="bg-ivory text-left text-xs uppercase tracking-wider text-muted">
          <tr>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.reference') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.guest') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.villaName') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.checkIn') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.checkOut') }}</th>
            <th class="px-4 py-3 text-right font-semibold">{{ $t('admin.total') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.status') }}</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in data?.items" :key="b.id" class="border-t border-sand-100 hover:bg-ivory">
            <td class="px-4 py-3 font-mono text-xs">
              <NuxtLink :to="localePath(`/admin/bookings/${b.id}`)" class="text-charcoal hover:text-jungle-700">{{ b.reference }}</NuxtLink>
            </td>
            <td class="px-4 py-3">
              <p class="text-charcoal-soft">{{ b.guestName }}</p>
              <p class="text-xs text-muted">{{ b.guestEmail }}</p>
            </td>
            <td class="px-4 py-3 text-charcoal-soft">{{ b.villaName || b.villaSlug }}</td>
            <td class="px-4 py-3 text-charcoal-soft">{{ b.checkIn }}</td>
            <td class="px-4 py-3 text-charcoal-soft">{{ b.checkOut }}</td>
            <td class="px-4 py-3 text-right font-medium text-jungle-800">{{ formatIDR(b.totalIdr) }}</td>
            <td class="px-4 py-3">
              <UBadge :color="statusColor(b.status)" variant="soft" :label="$t(`admin.status.${b.status}`)" />
            </td>
            <td class="px-4 py-3 text-right">
              <UButton size="xs" variant="ghost" icon="ph:eye-bold" :to="localePath(`/admin/bookings/${b.id}`)" class="!min-h-9" />
            </td>
          </tr>
          <tr v-if="!data?.items.length">
            <td colspan="8" class="px-4 py-8 text-center text-muted">{{ $t('admin.noBookings') }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="mt-4 flex items-center justify-center gap-2">
      <UButton size="sm" variant="ghost" icon="ph:caret-left-bold" :disabled="filter.page <= 1" @click="filter.page--" class="!min-h-11" />
      <span class="text-sm text-muted">{{ filter.page }} / {{ totalPages }}</span>
      <UButton size="sm" variant="ghost" icon="ph:caret-right-bold" :disabled="filter.page >= totalPages" @click="filter.page++" class="!min-h-11" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t, locale } = useI18n()
const localePath = useLocalePath()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const route = useRoute()
const router = useRouter()

const filter = reactive({
  status: (route.query.status as string) || 'all',
  page: Number(route.query.page) || 1,
})

const statusFilters = [
  { value: 'all', label: 'admin.statusAll' },
  { value: 'pending', label: 'admin.status.pending' },
  { value: 'confirmed', label: 'admin.status.confirmed' },
  { value: 'completed', label: 'admin.status.completed' },
  { value: 'cancelled', label: 'admin.status.cancelled' },
  { value: 'expired', label: 'admin.status.expired' },
] as const

function setStatus(value: string) {
  filter.status = value
  filter.page = 1
  router.replace({ query: { status: value, page: '1' } })
}

const { data } = useFetch('/api/admin/bookings', {
  query: computed(() => ({ status: filter.status, page: filter.page, locale: locale.value })),
  transform: (r: any) => r.data,
})

const totalPages = computed(() => data.value ? Math.ceil(data.value.total / 20) : 0)

function statusColor(status: string) {
  if (status === 'confirmed') return 'jungle'
  if (status === 'pending') return 'gold'
  if (status === 'completed') return 'jungle'
  return 'red'
}

useSeoMeta({ title: () => `${$t('admin.bookings')} — Admin` })
</script>
