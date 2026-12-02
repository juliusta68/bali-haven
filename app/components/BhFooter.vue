<template>
  <footer class="mt-section border-t border-sand-200 bg-jungle-800 text-ivory">
    <div class="container-editorial py-16 lg:py-20">
      <div class="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
        <!-- Brand block -->
        <div class="lg:col-span-1">
          <p class="font-serif text-3xl">Bali Haven</p>
          <p class="mt-3 max-w-xs text-sm text-ivory/70">
            {{ $t('app.tagline') }}
          </p>
          <div class="mt-6 flex items-center gap-3">
            <UButton
              v-for="social in socials"
              :key="social.key"
              color="neutral"
              variant="ghost"
              size="sm"
              :icon="social.icon"
              :to="social.to"
              :aria-label="$t(`footer.social.${social.key}`)"
              class="icon-only !min-h-11 !min-w-11 !text-ivory/70 hover:!text-gold-300"
              external
            />
          </div>
        </div>

        <!-- Link columns -->
        <FooterColumn
          v-for="col in columns"
          :key="col.titleKey"
          :title="$t(col.titleKey)"
          :links="col.links.map((l) => ({ label: $t(l.label), to: localePath(l.to) }))"
        />

        <!-- Newsletter -->
        <div>
          <p class="eyebrow !text-gold-300">{{ $t('footer.newsletter.title') }}</p>
          <p class="mt-3 text-sm text-ivory/70">{{ $t('footer.newsletter.description') }}</p>
          <form class="mt-4 flex gap-2" @submit.prevent="onSubscribe">
            <UInput
              v-model="email"
              type="email"
              :placeholder="$t('footer.newsletter.placeholder')"
              size="sm"
              class="flex-1"
              :ui="{ base: '!bg-ivory/5 !border-ivory/20 !text-ivory placeholder:!text-ivory/40' }"
            />
            <UButton
              type="submit"
              color="primary"
              variant="solid"
              size="sm"
              :label="$t('footer.newsletter.cta')"
              class="!bg-gold-400 !text-charcoal hover:!bg-gold-300"
            />
          </form>
        </div>
      </div>

      <!-- Bottom bar -->
      <div class="mt-16 flex flex-col items-center justify-between gap-4 border-t border-ivory/15 pt-8 text-xs text-ivory/50 sm:flex-row">
        <p>© {{ year }} Bali Haven — {{ $t('footer.rights') }}</p>
        <div class="flex items-center gap-6">
          <NuxtLink :to="localePath('/privacy')" class="hover:text-gold-300">{{ $t('footer.privacy') }}</NuxtLink>
          <NuxtLink :to="localePath('/terms')" class="hover:text-gold-300">{{ $t('footer.terms') }}</NuxtLink>
          <span class="font-mono">{{ baliTimeLabel }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

const year = new Date().getFullYear()
const email = ref('')
function onSubscribe() {
  // Placeholder — wired in Phase 5 (auth + newsletter)
  console.log('[footer] subscribe', email.value)
}

// Bali time live label — refreshes every minute
const baliTimeLabel = ref('')
function updateTime() {
  baliTimeLabel.value = new Date().toLocaleString('id-ID', {
    timeZone: 'Asia/Makassar',
    hour: '2-digit',
    minute: '2-digit',
  })
}
onMounted(() => {
  updateTime()
  const id = setInterval(updateTime, 60_000)
  onBeforeUnmount(() => clearInterval(id))
})

const columns = [
  {
    titleKey: 'footer.col1Title',
    links: [
      { label: 'nav.villas', to: '/villas' },
      { label: 'nav.experiences', to: '/experiences' },
      { label: 'footer.col1Link1', to: '/villas/featured' },
      { label: 'footer.col1Link2', to: '/villas/last-minute' },
    ],
  },
  {
    titleKey: 'footer.col2Title',
    links: [
      { label: 'nav.about', to: '/about' },
      { label: 'footer.col2Link1', to: '/about/team' },
      { label: 'footer.col2Link2', to: '/about/sustainability' },
      { label: 'nav.contact', to: '/contact' },
    ],
  },
  {
    titleKey: 'footer.col3Title',
    links: [
      { label: 'footer.col3Link1', to: '/help' },
      { label: 'footer.col3Link2', to: '/faq' },
      { label: 'footer.col3Link3', to: '/cancellation' },
    ],
  },
] as const

const socials = [
  { key: 'instagram', icon: 'ph:instagram-logo-bold', to: 'https://instagram.com' },
  { key: 'whatsapp', icon: 'ph:whatsapp-logo-bold', to: 'https://wa.me/6281234567890' },
  { key: 'email', icon: 'ph:envelope-bold', to: 'mailto:hello@bali-haven.id' },
] as const
</script>
