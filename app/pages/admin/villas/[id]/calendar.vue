<template>
  <div v-if="pending">
    <USkeleton class="h-8 w-64" />
    <USkeleton class="mt-4 h-96 w-full rounded-[var(--radius-lg)]" />
  </div>

  <div v-else-if="error || !villa">
    <BhErrorState :title="$t('error.notFoundTitle')" :description="String(error)" :retry="true" @retry="refresh()" />
  </div>

  <div v-else>
    <!-- Header -->
    <div class="flex items-center gap-3">
      <UButton color="neutral" variant="ghost" size="sm" icon="ph:arrow-left-bold" :to="localePath(`/admin/villas/${villa.id}`)" class="!min-h-11" />
      <h1 class="font-serif text-2xl text-jungle-900">{{ $t('admin.calendar') }}: {{ villa.slug }}</h1>
    </div>

    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <!-- Seasonal rates -->
      <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
        <div class="flex items-center justify-between">
          <p class="eyebrow !text-gold-600">{{ $t('admin.seasonalRates') }}</p>
          <UButton size="xs" variant="ghost" icon="ph:plus-bold" :label="$t('admin.addRate')" class="!min-h-9" @click="showRateForm = !showRateForm" />
        </div>

        <!-- Add rate form -->
        <div v-if="showRateForm" class="mt-3 rounded-[var(--radius-md)] border border-sand-200 p-3">
          <div class="grid gap-2 sm:grid-cols-2">
            <UInput v-model="newRate.name" placeholder="Nama tarif (Low Season)" class="sm:col-span-2" />
            <UInput v-model="newRate.startDate" type="date" />
            <UInput v-model="newRate.endDate" type="date" />
            <UInput v-model.number="newRate.priceIdr" type="number" placeholder="Harga IDR" />
            <UInput v-model.number="newRate.minNights" type="number" placeholder="Min malam (opsional)" />
          </div>
          <div class="mt-2 flex gap-2">
            <UButton size="xs" color="primary" :label="$t('admin.save')" :loading="savingRate" @click="addRate" class="!min-h-9" />
            <UButton size="xs" variant="ghost" :label="$t('common.cancel')" @click="showRateForm = false" class="!min-h-9" />
          </div>
        </div>

        <!-- Rates list -->
        <div class="mt-4 space-y-2">
          <div v-for="rate in villa.seasonalRates" :key="rate.id" class="flex items-center justify-between rounded-[var(--radius-sm)] bg-ivory px-3 py-2">
            <div>
              <p class="text-sm font-medium text-charcoal">{{ rate.name }}</p>
              <p class="text-xs text-muted">{{ rate.startDate }} → {{ rate.endDate }}</p>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-sm font-semibold text-jungle-800">{{ formatIDR(rate.priceIdr) }}</span>
              <button class="icon-only text-red-500 hover:bg-red-50" @click="deleteRate(rate.id)">
                <UIcon name="ph:trash-bold" class="size-4" />
              </button>
            </div>
          </div>
          <p v-if="!villa.seasonalRates.length" class="text-sm text-muted py-4 text-center">{{ $t('admin.noRates') }}</p>
        </div>
      </div>

      <!-- Availability blocks -->
      <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
        <div class="flex items-center justify-between">
          <p class="eyebrow !text-gold-600">{{ $t('admin.availabilityBlocks') }}</p>
          <UButton size="xs" variant="ghost" icon="ph:plus-bold" :label="$t('admin.addBlock')" class="!min-h-9" @click="showBlockForm = !showBlockForm" />
        </div>

        <!-- Add block form -->
        <div v-if="showBlockForm" class="mt-3 rounded-[var(--radius-md)] border border-sand-200 p-3">
          <div class="grid gap-2 sm:grid-cols-2">
            <UInput v-model="newBlock.startDate" type="date" />
            <UInput v-model="newBlock.endDate" type="date" />
            <USelectMenu v-model="newBlock.reason" :items="reasonOptions" class="sm:col-span-2" />
            <UInput v-model="newBlock.note" placeholder="Catatan (opsional)" class="sm:col-span-2" />
          </div>
          <div class="mt-2 flex gap-2">
            <UButton size="xs" color="primary" :label="$t('admin.save')" :loading="savingBlock" @click="addBlock" class="!min-h-9" />
            <UButton size="xs" variant="ghost" :label="$t('common.cancel')" @click="showBlockForm = false" class="!min-h-9" />
          </div>
        </div>

        <!-- Blocks list -->
        <div class="mt-4 space-y-2">
          <div v-for="block in villa.availabilityBlocks" :key="block.id" class="flex items-center justify-between rounded-[var(--radius-sm)] bg-ivory px-3 py-2">
            <div>
              <p class="text-sm font-medium text-charcoal">{{ block.startDate }} → {{ block.endDate }}</p>
              <p class="text-xs text-muted">{{ block.reason }}{{ block.note ? ` · ${block.note}` : '' }}</p>
            </div>
            <button class="icon-only text-red-500 hover:bg-red-50" @click="deleteBlock(block.id)">
              <UIcon name="ph:trash-bold" class="size-4" />
            </button>
          </div>
          <p v-if="!villa.availabilityBlocks.length" class="text-sm text-muted py-4 text-center">{{ $t('admin.noBlocks') }}</p>
        </div>
      </div>
    </div>

    <!-- Calendar preview -->
    <div class="mt-6 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-5">
      <p class="eyebrow !text-gold-600">{{ $t('admin.calendarPreview') }}</p>
      <BhAvailabilityCalendar :calendar="calendar" @select="() => {}" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const id = computed(() => route.params.id as string)

const { data: villa, pending, error, refresh } = useFetch(() => `/api/admin/villas/${id.value}`, {
  transform: (r: any) => r.data,
})

// Calendar composable
const calendar = useAvailabilityCalendar(() => villa.value?.id || '')

// Rate form
const showRateForm = ref(false)
const newRate = reactive({ name: '', startDate: '', endDate: '', priceIdr: 0, minNights: undefined as number | undefined })
const savingRate = ref(false)

async function addRate() {
  if (!newRate.name || !newRate.startDate || !newRate.endDate || !newRate.priceIdr) return
  savingRate.value = true
  try {
    await $fetch(`/api/admin/villas/${id.value}/rates`, { method: 'POST', body: newRate })
    showRateForm.value = false
    newRate.name = ''; newRate.startDate = ''; newRate.endDate = ''; newRate.priceIdr = 0; newRate.minNights = undefined
    await refresh()
    calendar.refresh()
  } catch (e: any) {
    alert(e?.data?.statusMessage)
  } finally {
    savingRate.value = false
  }
}

async function deleteRate(rateId: string) {
  if (!confirm('Delete this rate?')) return
  await $fetch(`/api/admin/rates/${rateId}`, { method: 'DELETE' })
  await refresh()
  calendar.refresh()
}

// Block form
const showBlockForm = ref(false)
const newBlock = reactive({ startDate: '', endDate: '', reason: 'maintenance', note: '' })
const savingBlock = ref(false)
const reasonOptions = [
  { label: 'Maintenance', value: 'maintenance' },
  { label: 'Owner stay', value: 'owner' },
  { label: 'Holiday', value: 'holiday' },
]

async function addBlock() {
  if (!newBlock.startDate || !newBlock.endDate) return
  savingBlock.value = true
  try {
    await $fetch(`/api/admin/villas/${id.value}/blocks`, { method: 'POST', body: newBlock })
    showBlockForm.value = false
    newBlock.startDate = ''; newBlock.endDate = ''; newBlock.note = ''
    await refresh()
    calendar.refresh()
  } catch (e: any) {
    alert(e?.data?.statusMessage)
  } finally {
    savingBlock.value = false
  }
}

async function deleteBlock(blockId: string) {
  if (!confirm('Delete this block?')) return
  await $fetch(`/api/admin/blocks/${blockId}`, { method: 'DELETE' })
  await refresh()
  calendar.refresh()
}

useSeoMeta({ title: () => `${$t('admin.calendar')} — Admin` })
</script>
