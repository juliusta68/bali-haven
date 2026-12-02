<template>
  <div class="flex items-center justify-between rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft px-4 py-3">
    <div>
      <p class="font-sans text-sm font-medium text-charcoal">{{ label }}</p>
      <p v-if="desc" class="text-xs text-muted">{{ desc }}</p>
    </div>
    <div class="flex items-center gap-2">
      <button
        type="button"
        class="icon-only flex size-9 items-center justify-center rounded-full border border-sand-300 text-charcoal-soft hover:border-jungle-500 hover:text-jungle-700 disabled:opacity-40"
        :disabled="modelValue <= min"
        :aria-label="$t('common.close')"
        @click="dec"
      >
        <UIcon name="ph:minus-bold" class="size-4" />
      </button>
      <span class="w-8 text-center font-serif text-lg text-charcoal">{{ modelValue }}</span>
      <button
        type="button"
        class="icon-only flex size-9 items-center justify-center rounded-full border border-sand-300 text-charcoal-soft hover:border-jungle-500 hover:text-jungle-700 disabled:opacity-40"
        :disabled="modelValue >= max"
        :aria-label="$t('common.confirm')"
        @click="inc"
      >
        <UIcon name="ph:plus-bold" class="size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

const props = defineProps<{
  modelValue: number
  label: string
  desc?: string
  min: number
  max: number
}>()

const emit = defineEmits<{ 'update:modelValue': [v: number] }>()

function inc() {
  if (props.modelValue < props.max) emit('update:modelValue', props.modelValue + 1)
}
function dec() {
  if (props.modelValue > props.min) emit('update:modelValue', props.modelValue - 1)
}
</script>
