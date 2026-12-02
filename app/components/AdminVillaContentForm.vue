<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
    <!-- Villa core fields -->
    <p class="eyebrow !text-gold-600">{{ $t('admin.coreFields') }}</p>
    <div class="mt-3 grid gap-4 sm:grid-cols-3">
      <UFormField label="Slug">
        <UInput v-model="form.slug" class="w-full font-mono" />
      </UFormField>
      <UFormField :label="$t('admin.bedrooms')">
        <UInput v-model.number="form.bedrooms" type="number" min="0" max="20" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.maxGuests')">
        <UInput v-model.number="form.maxGuests" type="number" min="1" max="50" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.bathrooms')">
        <UInput v-model.number="form.bathrooms" type="number" min="0" max="20" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.sizeSqm')">
        <UInput v-model.number="form.sizeSqm" type="number" min="0" class="w-full" />
      </UFormField>
      <UFormField :label="$t('admin.address')">
        <UInput v-model="form.address" class="w-full" />
      </UFormField>
    </div>

    <div class="mt-4 flex gap-4">
      <UCheckbox v-model="form.published" :label="$t('admin.published')" />
      <UCheckbox v-model="form.featured" :label="$t('admin.featured')" />
    </div>

    <USeparator class="my-6" />

    <!-- ID translation -->
    <p class="eyebrow !text-gold-600">{{ $t('admin.contentId') }}</p>
    <div class="mt-3 space-y-3">
      <UFormField label="Nama (ID)">
        <UInput v-model="form.translations.id.name" class="w-full" />
      </UFormField>
      <UFormField label="Ringkasan (ID)">
        <UTextarea v-model="form.translations.id.summary" :rows="2" class="w-full" />
      </UFormField>
      <UFormField label="Deskripsi (ID)">
        <UTextarea v-model="form.translations.id.description" :rows="6" class="w-full" />
      </UFormField>
    </div>

    <USeparator class="my-6" />

    <!-- EN translation -->
    <p class="eyebrow !text-gold-600">{{ $t('admin.contentEn') }}</p>
    <div class="mt-3 space-y-3">
      <UFormField label="Name (EN)">
        <UInput v-model="form.translations.en.name" class="w-full" />
      </UFormField>
      <UFormField label="Summary (EN)">
        <UTextarea v-model="form.translations.en.summary" :rows="2" class="w-full" />
      </UFormField>
      <UFormField label="Description (EN)">
        <UTextarea v-model="form.translations.en.description" :rows="6" class="w-full" />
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
  slug: props.villa.slug,
  bedrooms: props.villa.bedrooms,
  bathrooms: props.villa.bathrooms,
  maxGuests: props.villa.maxGuests,
  sizeSqm: props.villa.sizeSqm ?? 0,
  address: props.villa.address ?? '',
  published: props.villa.published,
  featured: props.villa.featured,
  translations: {
    id: {
      name: props.villa.translations.id?.name ?? '',
      summary: props.villa.translations.id?.summary ?? '',
      description: props.villa.translations.id?.description ?? '',
    },
    en: {
      name: props.villa.translations.en?.name ?? '',
      summary: props.villa.translations.en?.summary ?? '',
      description: props.villa.translations.en?.description ?? '',
    },
  },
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
