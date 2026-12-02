<template>
  <div class="flex min-h-screen flex-col bg-ivory text-charcoal">
    <!-- Skip to content — keyboard accessibility -->
    <a
      :href="`#${skipId}`"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[var(--radius-md)] focus:bg-jungle-700 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ivory"
    >
      {{ $t('common.skipToContent') }}
    </a>

    <BhNavbar />

    <main :id="skipId" class="flex-1" tabindex="-1">
      <slot />
    </main>

    <BhFooter />
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const skipId = 'main-content'
</script>
