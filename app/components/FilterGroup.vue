<template>
  <div class="mb-1.5 mt-2">
    <p class="eyebrow !text-[10px]">{{ label }}</p>
  </div>
  <div class="filter-group">
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string }>()
</script>
