<template>
  <div class="container-editorial py-section lg:py-section-lg">
    <BhSectionHeading
      :eyebrow="$t('nav.contact')"
      :title="$t('nav.contact')"
      :description="$t('app.description')"
    />
    <div class="grid gap-8 md:grid-cols-2">
      <div class="space-y-4">
        <div class="flex items-start gap-3">
          <UIcon name="ph:envelope-bold" class="mt-1 size-5 text-jungle-600" />
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Email</p>
            <p class="text-sm text-charcoal">hello@bali-haven.id</p>
          </div>
        </div>
        <div class="flex items-start gap-3">
          <UIcon name="ph:whatsapp-logo-bold" class="mt-1 size-5 text-jungle-600" />
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">WhatsApp</p>
            <p class="text-sm text-charcoal">+62 812 3456 7890</p>
          </div>
        </div>
        <div class="flex items-start gap-3">
          <UIcon name="ph:map-pin-bold" class="mt-1 size-5 text-jungle-600" />
          <div>
            <p class="text-xs uppercase tracking-wider text-muted">Office</p>
            <p class="text-sm text-charcoal">Jl. Pantai Kuta, Bali, Indonesia</p>
          </div>
        </div>
      </div>
      <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
        <p class="eyebrow !text-gold-600">{{ $t('footer.newsletter.title') }}</p>
        <p class="mt-3 text-sm text-muted">{{ $t('footer.newsletter.description') }}</p>
        <form class="mt-4 space-y-3" @submit.prevent="">
          <UInput placeholder="Nama Anda" class="w-full" />
          <UInput type="email" :placeholder="$t('footer.newsletter.placeholder')" class="w-full" />
          <UButton type="submit" color="primary" variant="solid" :label="$t('footer.newsletter.cta')" class="w-full" />
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
useSeoMeta({ title: () => `${$t('nav.contact')} — ${$t('app.name')}` })
</script>
