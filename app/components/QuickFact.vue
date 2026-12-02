<template>
  <div class="rounded-[var(--radius-md)] border border-sand-200 bg-ivory-soft p-4 text-center">
    <UIcon :name="icon" class="size-6 text-jungle-600" />
    <p class="mt-2 font-serif text-xl text-charcoal">{{ value }}</p>
    <p class="text-xs uppercase tracking-wider text-muted">{{ label }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  icon: string
  label: string
  value: string
}>()
</script>
