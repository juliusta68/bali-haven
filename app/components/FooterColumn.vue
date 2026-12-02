<template>
  <div>
    <p class="eyebrow !text-gold-300">{{ title }}</p>
    <ul class="mt-4 space-y-3">
      <li v-for="link in links" :key="link.label">
        <NuxtLink
          :to="link.to"
          class="inline-flex min-h-6 items-center text-sm text-ivory/70 transition-colors hover:text-gold-300"
        >
          {{ link.label }}
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  links: Array<{ label: string; to: string }>
}>()
</script>
