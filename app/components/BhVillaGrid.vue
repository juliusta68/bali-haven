<template>
  <div>
    <!-- Loading skeleton grid -->
    <div v-if="pending" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <BhSkeleton v-for="i in skeletonCount" :key="i" />
    </div>

    <!-- Error state -->
    <BhErrorState
      v-else-if="error"
      :title="$t('common.error')"
      :description="String(error)"
      :retry="true"
      @retry="$emit('retry')"
    />

    <!-- Empty state -->
    <BhEmptyState
      v-else-if="!villas.length"
      :title="$t('villa.emptyTitle')"
      :description="$t('villa.emptyDescription')"
      icon="ph:magnifying-glass-bold"
    >
      <template #action>
        <slot name="emptyAction" />
      </template>
    </BhEmptyState>

    <!-- Villa grid -->
    <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <BhVillaCard v-for="villa in villas" :key="villa.id" :villa="villa" />
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()

defineProps<{
  villas: Array<any>
  pending?: boolean
  error?: unknown
  skeletonCount?: number
}>()

defineEmits<{ retry: [] }>()
</script>
