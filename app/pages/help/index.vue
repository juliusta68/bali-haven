<template>
  <div class="container-editorial py-section lg:py-section-lg">
    <BhSectionHeading :eyebrow="$t('footer.col3Title')" :title="$t('footer.col3Title')" :divider="false" />
    <BhEmptyState
      :title="$t('footer.col3Link1')"
      :description="$t('app.description')"
      icon="ph:question-bold"
    />
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
useSeoMeta({ title: () => `${$t('footer.col3Title')} — ${$t('app.name')}` })
</script>
