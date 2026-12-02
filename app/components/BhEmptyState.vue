<template>
  <div
    class="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-sand-300 bg-ivory-soft px-6 py-16 text-center"
    data-testid="bh-emptystate"
    role="status"
  >
    <div
      class="flex size-16 items-center justify-center rounded-full bg-sand-100 text-gold-500"
      aria-hidden="true"
    >
      <UIcon :name="icon" class="size-8" />
    </div>

    <p class="mt-6 font-serif text-xl text-charcoal">{{ title }}</p>
    <p v-if="description" class="mt-2 max-w-md text-sm text-muted">{{ description }}</p>

    <slot name="action" />
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    icon?: string
  }>(),
  {
    icon: 'ph:magnifying-glass-bold',
  },
)
</script>
