<template>
  <div class="grid grid-cols-[120px_1fr] items-baseline gap-6 border-t border-sand-200 pt-4 first:border-t-0 first:pt-0">
    <div>
      <p class="font-mono text-xs text-muted">{{ name }}</p>
      <p class="text-[10px] text-muted-soft">{{ font === 'serif' ? 'Cormorant Garamond' : 'Inter' }}</p>
    </div>
    <p
      class="text-charcoal"
      :class="[size, font === 'serif' ? 'font-serif' : 'font-sans']"
    >{{ sample }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  name: string
  font: 'serif' | 'sans'
  size: string
  sample: string
}>()
</script>
