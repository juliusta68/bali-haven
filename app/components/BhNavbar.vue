<template>
  <header
    class="sticky top-0 z-50 w-full border-b glass"
    data-testid="bh-navbar"
  >
    <div class="container-editorial flex h-16 items-center justify-between gap-4 lg:h-20">
      <!-- Brand -->
      <NuxtLink
        :to="localePath('/')"
        class="group flex items-center gap-2.5"
        aria-label="Bali Haven — home"
      >
        <span
          class="font-serif text-2xl font-semibold tracking-tight text-jungle-800 transition-colors group-hover:text-jungle-600 lg:text-3xl"
        >
          Bali Haven
        </span>
        <span class="hidden h-6 w-px bg-sand-300 sm:inline-block" aria-hidden="true" />
        <span class="hidden font-sans text-xs uppercase tracking-[0.2em] text-gold-600 sm:inline">
          {{ $t('app.tagline') }}
        </span>
      </NuxtLink>

      <!-- Desktop nav -->
      <nav class="hidden items-center gap-1 lg:flex" aria-label="Main">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.key"
          :to="localePath(link.to)"
          class="inline-flex min-h-11 items-center rounded-[var(--radius-sm)] px-3.5 py-2 text-sm font-medium text-charcoal-soft transition-colors hover:bg-ivory-deep hover:text-jungle-800"
          active-class="text-jungle-800 bg-ivory-deep"
        >
          {{ $t(`nav.${link.key}`) }}
        </NuxtLink>
      </nav>

      <!-- Actions -->
      <div class="flex items-center gap-2">
        <ULocaleSwitcher />
        <BhColorModeToggle />
        <UButton
          color="primary"
          variant="solid"
          size="sm"
          :label="$t('nav.book')"
          icon="ph:calendar-check-bold"
          :to="localePath('/design')"
          class="hidden sm:inline-flex"
        />
        <!-- Mobile menu toggle -->
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :icon="open ? 'ph:x-bold' : 'ph:list-bold'"
          class="icon-only lg:hidden"
          :aria-label="open ? $t('nav.closeMenu') : $t('nav.openMenu')"
          :aria-expanded="open"
          @click="open = !open"
        />
      </div>
    </div>

    <!-- Mobile drawer -->
    <Transition
      enter-active-class="transition-[max-height,opacity] duration-[var(--duration-base)] [transition-timing-function:var(--ease-luxury)] overflow-hidden"
      leave-active-class="transition-[max-height,opacity] duration-[var(--duration-base)] [transition-timing-function:var(--ease-luxury)] overflow-hidden"
      enter-from-class="max-h-0 opacity-0"
      leave-to-class="max-h-0 opacity-0"
      enter-to-class="max-h-96 opacity-100"
      leave-from-class="max-h-96 opacity-100"
    >
      <nav
        v-if="open"
        class="border-t border-sand-200 bg-ivory-soft lg:hidden"
        aria-label="Mobile"
      >
        <div class="container-editorial flex flex-col py-2">
          <NuxtLink
            v-for="link in navLinks"
            :key="link.key"
            :to="localePath(link.to)"
            class="inline-flex min-h-12 items-center px-2 py-3 font-serif text-lg text-charcoal transition-colors hover:text-jungle-700"
            active-class="text-jungle-700"
            @click="open = false"
          >
            {{ $t(`nav.${link.key}`) }}
          </NuxtLink>
        </div>
      </nav>
    </Transition>
  </header>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

const open = ref(false)

// Close on route change
const route = useRoute()
watch(() => route.fullPath, () => { open.value = false })

const navLinks = [
  { key: 'villas', to: '/villas' },
  { key: 'experiences', to: '/experiences' },
  { key: 'about', to: '/about' },
  { key: 'contact', to: '/contact' },
  { key: 'design', to: '/design' },
] as const
</script>
