<template>
  <div class="overflow-hidden rounded-[var(--radius-md)] border border-sand-200">
    <!-- Swatches -->
    <div class="flex h-24">
      <div
        v-for="s in shades"
        :key="s.name"
        :style="{ backgroundColor: s.hex }"
        class="flex-1"
        :title="`${s.name} — ${s.hex}`"
      />
    </div>
    <!-- Label -->
    <div class="bg-ivory-soft p-3">
      <p class="font-serif text-base text-charcoal">{{ label }}</p>
      <p class="mt-1 text-xs text-muted">{{ contrast }}</p>
      <div class="mt-2 space-y-0.5">
        <p v-for="s in shades" :key="s.name" class="font-mono text-[10px] text-muted">
          {{ s.name }} <span class="text-charcoal-soft">{{ s.hex }}</span>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  label: string
  shades: Array<{ name: string; hex: string }>
  contrast: string
}>()
</script>
