<template>
  <div>
    <div class="flex items-center justify-between">
      <div>
        <h1 class="font-serif text-2xl text-jungle-900">{{ $t('admin.villas') }}</h1>
        <p class="mt-1 text-sm text-muted">{{ data?.items.length ?? 0 }} {{ $t('admin.villasCount') }}</p>
      </div>
      <UButton
        color="primary"
        variant="solid"
        size="md"
        :label="$t('admin.newVilla')"
        icon="ph:plus-bold"
        :to="localePath('/admin/villas/new')"
      />
    </div>

    <!-- Table -->
    <div class="mt-6 overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft">
      <table class="w-full text-sm">
        <thead class="bg-ivory text-left text-xs uppercase tracking-wider text-muted">
          <tr>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.villaName') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.area') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.bedrooms') }}</th>
            <th class="px-4 py-3 text-right font-semibold">{{ $t('admin.priceNight') }}</th>
            <th class="px-4 py-3 font-semibold">{{ $t('admin.status') }}</th>
            <th class="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in data?.items" :key="v.id" class="border-t border-sand-100 hover:bg-ivory">
            <td class="px-4 py-3">
              <NuxtLink :to="localePath(`/admin/villas/${v.id}`)" class="font-medium text-charcoal hover:text-jungle-700">
                {{ v.name }}
              </NuxtLink>
              <p class="font-mono text-xs text-muted">{{ v.slug }}</p>
            </td>
            <td class="px-4 py-3 text-charcoal-soft">{{ v.areaName || '—' }}</td>
            <td class="px-4 py-3 text-charcoal-soft">{{ v.bedrooms }}</td>
            <td class="px-4 py-3 text-right font-medium text-jungle-800">{{ formatIDR(v.basePriceIdr) }}</td>
            <td class="px-4 py-3">
              <UBadge
                :color="v.status === 'published' ? 'jungle' : v.status === 'draft' ? 'gold' : 'red'"
                variant="soft"
                :label="$t(`admin.villaStatus.${v.status}`)"
              />
            </td>
            <td class="px-4 py-3 text-right">
              <UButton
                size="xs"
                variant="ghost"
                icon="ph:pencil-bold"
                class="!min-h-9"
                :to="localePath(`/admin/villas/${v.id}`)"
              />
            </td>
          </tr>
          <tr v-if="!data?.items.length">
            <td colspan="6" class="px-4 py-8 text-center text-muted">{{ $t('admin.noVillas') }}</td>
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
const { locale } = useI18n()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const { data } = useFetch('/api/admin/villas', {
  query: { locale },
  transform: (r: any) => r.data,
})

useSeoMeta({ title: () => `${$t('admin.villas')} — Admin` })
</script>
