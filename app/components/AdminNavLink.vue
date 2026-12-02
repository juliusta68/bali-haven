<template>
  <NuxtLink
    :to="to"
    class="flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-colors"
    :class="dark
      ? 'text-ivory/70 hover:bg-ivory/10 hover:text-ivory'
      : 'text-ivory/70 hover:bg-ivory/10 hover:text-ivory'"
    active-class="!bg-gold-400/20 !text-gold-300 font-medium"
  >
    <UIcon :name="icon" class="size-4 shrink-0" />
    <span>{{ label }}</span>
  </NuxtLink>
</template>

<script setup lang="ts">
defineProps<{
  to: string
  icon: string
  label: string
  dark?: boolean
}>()
</script>
