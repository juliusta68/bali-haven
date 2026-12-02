<template>
  <USelectMenu
    :model-value="modelValue"
    :items="options"
    icon="ph:sort-ascending-bold"
    class="min-w-48"
    @update:model-value="(v: any) => $emit('update:modelValue', v)"
  >
    <template #label>
      <span class="text-xs uppercase tracking-wider text-gold-600">{{ $t('filter.sortBy') }}:</span>
      <span class="ml-1 text-sm font-medium text-charcoal">{{ currentLabel }}</span>
    </template>
  </USelectMenu>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

type SortValue = 'featured' | 'price_asc' | 'price_desc' | 'bedrooms_desc' | 'newest'

const props = defineProps<{ modelValue: SortValue }>()
const emit = defineEmits<{
  'update:modelValue': [v: SortValue]
  change: [v: SortValue]
}>()

const options = computed(() => [
  { label: $t('filter.sortFeatured'), value: 'featured' },
  { label: $t('filter.sortPriceAsc'), value: 'price_asc' },
  { label: $t('filter.sortPriceDesc'), value: 'price_desc' },
  { label: $t('filter.sortBedrooms'), value: 'bedrooms_desc' },
  { label: $t('filter.sortNewest'), value: 'newest' },
])

const currentLabel = computed(() =>
  options.value.find((o) => o.value === props.modelValue)?.label ?? options.value[0]!.label,
)

// Re-emit change on update
watch(() => props.modelValue, (v) => emit('change', v))
</script>
