<template>
  <div class="flex items-center gap-2 text-sm" data-testid="bh-stepper">
    <div
      v-for="step in steps"
      :key="step.n"
      class="flex items-center gap-2"
    >
      <div
        class="flex size-9 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors"
        :class="stepClass(step.n)"
      >
        <UIcon v-if="current > step.n" name="ph:check-bold" class="size-4" />
        <span v-else>{{ step.n }}</span>
      </div>
      <span
        class="hidden text-sm sm:inline"
        :class="current >= step.n ? 'font-medium text-charcoal' : 'text-muted'"
      >
        {{ $t(step.label) }}
      </span>
      <div v-if="step.n < 3" class="h-px w-8 bg-sand-300" />
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

defineProps<{ current: number }>()

const steps = [
  { n: 1, label: 'booking.step1Title' },
  { n: 2, label: 'booking.step2Title' },
  { n: 3, label: 'booking.step3Title' },
]

function stepClass(n: number) {
  const current = (getCurrentInstance()?.props?.current as number) || 1
  if (current > n) return 'border-jungle-600 bg-jungle-600 text-ivory'
  if (current === n) return 'border-jungle-600 bg-transparent text-jungle-700'
  return 'border-sand-300 bg-transparent text-muted'
}
</script>
