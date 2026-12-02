<template>
  <div class="container-editorial py-section lg:py-section-lg">
    <BhSectionHeading
      :eyebrow="$t('nav.experiences')"
      :title="$t('nav.experiences')"
      :description="$t('home.heroSubtitle')"
    />
    <BhEmptyState
      :title="$t('common.explore')"
      :description="$t('home.heroSubtitle')"
      icon="ph:compass-bold"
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
useSeoMeta({ title: () => `${$t('nav.experiences')} — ${$t('app.name')}` })
</script>
