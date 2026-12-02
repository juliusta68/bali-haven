<template>
  <div>
    <div class="flex items-center gap-3">
      <UButton color="neutral" variant="ghost" size="sm" icon="ph:arrow-left-bold" :to="localePath('/admin/villas')" class="!min-h-11" />
      <h1 class="font-serif text-2xl text-jungle-900">{{ $t('admin.newVilla') }}</h1>
    </div>

    <div class="mt-6 max-w-2xl rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
      <form class="space-y-4" @submit.prevent="create">
        <UFormField :label="$t('admin.slug')" hint="lowercase, hyphens only">
          <UInput v-model="form.slug" placeholder="villa-uluwatu-cliff" class="w-full font-mono" required />
        </UFormField>

        <UFormField :label="$t('admin.area')">
          <USelectMenu v-model="form.areaId" :items="areaOptions" placeholder="Pilih area" class="w-full" />
        </UFormField>

        <div class="grid gap-4 sm:grid-cols-3">
          <UFormField :label="$t('admin.bedrooms')">
            <UInput v-model.number="form.bedrooms" type="number" min="0" max="20" class="w-full" />
          </UFormField>
          <UFormField :label="$t('admin.bathrooms')">
            <UInput v-model.number="form.bathrooms" type="number" min="0" max="20" class="w-full" />
          </UFormField>
          <UFormField :label="$t('admin.maxGuests')">
            <UInput v-model.number="form.maxGuests" type="number" min="1" max="50" class="w-full" />
          </UFormField>
        </div>

        <UFormField :label="$t('admin.basePriceIdr')" hint="IDR per malam">
          <UInput v-model.number="form.basePriceIdr" type="number" min="0" class="w-full" />
        </UFormField>

        <UButton type="submit" color="primary" variant="solid" size="lg" :label="$t('admin.create')" :loading="loading" />
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

definePageMeta({ middleware: 'admin', layout: 'admin' })

const form = reactive({
  slug: '',
  areaId: '',
  bedrooms: 3,
  bathrooms: 3,
  maxGuests: 6,
  basePriceIdr: 5_000_000,
  cleaningFeeIdr: 350_000,
  serviceFeeIdr: 250_000,
  extraGuestFeeIdr: 250_000,
  baseGuestsIncluded: 4,
})

const { data: areasData } = useFetch('/api/areas', { transform: (r: any) => r.data })
const areaOptions = computed(() => (areasData.value || []).map((a: any) => ({ label: a.name, value: a.id })))

const loading = ref(false)
async function create() {
  loading.value = true
  try {
    const res = await $fetch('/api/admin/villas', { method: 'POST', body: form }) as any
    if (res.ok) {
      navigateTo(localePath(`/admin/villas/${res.data.id}`))
    }
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Failed')
  } finally {
    loading.value = false
  }
}

useSeoMeta({ title: () => `${$t('admin.newVilla')} — Admin` })
</script>
