<template>
  <div
    class="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-red-200 bg-red-50/50 px-6 py-16 text-center"
    data-testid="bh-errorstate"
    role="alert"
  >
    <div
      class="flex size-16 items-center justify-center rounded-full bg-red-100 text-red-600"
      aria-hidden="true"
    >
      <UIcon :name="icon" class="size-8" />
    </div>

    <p class="mt-6 font-serif text-xl text-charcoal">{{ title }}</p>
    <p v-if="description" class="mt-2 max-w-md text-sm text-muted">{{ description }}</p>

    <slot name="action">
      <UButton
        v-if="retry"
        color="primary"
        variant="solid"
        size="md"
        :label="$t('common.retry')"
        icon="ph:arrow-clockwise-bold"
        class="mt-6"
        @click="$emit('retry')"
      />
    </slot>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: string
    retry?: boolean
  }>(),
  {
    icon: 'ph:warning-circle-bold',
    retry: false,
  },
)

defineEmits<{ retry: [] }>()
</script>
