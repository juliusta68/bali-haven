<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-4">
    <div class="flex items-center gap-3">
      <div class="flex size-10 items-center justify-center rounded-[var(--radius-md)] bg-jungle-50 text-jungle-600">
        <UIcon :name="icon" class="size-5" />
      </div>
      <div class="flex-1">
        <p class="text-xs uppercase tracking-wider text-muted">{{ label }}</p>
        <p class="font-serif text-xl text-jungle-800">{{ value }}</p>
      </div>
    </div>
    <p v-if="hint" class="mt-2 text-xs text-muted">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; value: string; icon: string; hint?: string }>()
</script>
