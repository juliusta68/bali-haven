<template>
  <div class="container-editorial py-section lg:py-section-lg">
    <BhSectionHeading
      :eyebrow="$t('nav.about')"
      :title="$t('nav.about')"
      :description="$t('app.description')"
    />
    <div class="prose prose-lg max-w-none">
      <p class="text-base leading-relaxed text-muted">{{ $t('app.description') }}</p>
    </div>
    <BhEmptyState
      class="mt-12"
      :title="$t('common.explore')"
      :description="$t('home.heroSubtitle')"
      icon="ph:info-bold"
    >
      <template #action>
        <UButton class="mt-6" color="primary" variant="solid" :label="$t('home.ctaBrowse')" :to="localePath('/villas')" />
      </template>
    </BhEmptyState>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()
useSeoMeta({ title: () => `${$t('nav.about')} — ${$t('app.name')}` })
</script>
