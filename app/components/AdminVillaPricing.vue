<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
    <p class="eyebrow !text-gold-600">{{ $t('admin.pricingTitle') }}</p>

    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UFormField :label="$t('admin.basePriceIdr')">
        <UInput v-model.number="form.basePriceIdr" type="number" min="0" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.cleaningFeeIdr')">
        <UInput v-model.number="form.cleaningFeeIdr" type="number" min="0" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.serviceFeeIdr')">
        <UInput v-model.number="form.serviceFeeIdr" type="number" min="0" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.extraGuestFeeIdr')">
        <UInput v-model.number="form.extraGuestFeeIdr" type="number" min="0" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.baseGuestsIncluded')">
        <UInput v-model.number="form.baseGuestsIncluded" type="number" min="0" max="50" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.taxRateBps')" hint="1000 = 10%">
        <UInput v-model.number="form.taxRateBps" type="number" min="0" max="10000" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.minNights')">
        <UInput v-model.number="form.minNights" type="number" min="1" max="30" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.maxNights')">
        <UInput v-model.number="form.maxNights" type="number" min="1" max="90" class="w-full" />
      </UFormField>
    </div>

    <div class="mt-6 flex justify-end">
      <UButton color="primary" variant="solid" size="md" :label="$t('admin.save')" icon="ph:check-bold" :loading="saving" @click="save" />
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

const props = defineProps<{ villa: any }>()
const emit = defineEmits<{ saved: [] }>()

const form = reactive({
  basePriceIdr: props.villa.basePriceIdr,
  cleaningFeeIdr: props.villa.cleaningFeeIdr,
  serviceFeeIdr: props.villa.serviceFeeIdr,
  extraGuestFeeIdr: props.villa.extraGuestFeeIdr,
  baseGuestsIncluded: props.villa.baseGuestsIncluded,
  taxRateBps: props.villa.taxRateBps,
  minNights: props.villa.minNights,
  maxNights: props.villa.maxNights,
})

const saving = ref(false)
async function save() {
  saving.value = true
  try {
    await $fetch(`/api/admin/villas/${props.villa.id}`, { method: 'PUT', body: form })
    emit('saved')
  } catch (e: any) {
    alert(e?.data?.statusMessage || 'Save failed')
  } finally {
    saving.value = false
  }
}
</script>
