<template>
  <div
    class="overflow-hidden rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft"
    data-testid="bh-skeleton"
    role="status"
    :aria-label="$t('common.loading')"
  >
    <!-- Image skeleton -->
    <div class="aspect-[4/3] w-full bg-sand-100" />

    <!-- Body skeleton -->
    <div class="space-y-3 p-5">
      <USkeleton class="h-3 w-16" />
      <USkeleton class="h-5 w-3/4" />
      <USkeleton class="h-4 w-full" />
      <USkeleton class="h-4 w-2/3" />

      <div class="flex gap-4 pt-2">
        <USkeleton class="h-3 w-20" />
        <USkeleton class="h-3 w-20" />
        <USkeleton class="h-3 w-20" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
</script>
