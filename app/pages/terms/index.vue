<template>
  <div class="container-editorial py-section lg:py-section-lg">
    <BhSectionHeading :eyebrow="$t('footer.terms')" :title="$t('footer.terms')" :divider="false" />
    <div class="max-w-3xl space-y-6 text-base leading-relaxed text-muted">
      <p>{{ $t('app.description') }}</p>
      <p class="text-sm">Halaman ini akan diisi dengan syarat & ketentuan lengkap pada fase berikutnya.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
useSeoMeta({ title: () => `${$t('footer.terms')} — ${$t('app.name')}` })
</script>
