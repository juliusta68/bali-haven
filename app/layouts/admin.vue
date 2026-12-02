<template>
  <div class="min-h-screen bg-ivory-soft lg:grid lg:grid-cols-[260px_1fr]">
    <!-- Sidebar (desktop) -->
    <aside class="hidden border-r border-sand-200 bg-jungle-800 text-ivory lg:flex lg:flex-col">
      <!-- Brand -->
      <div class="border-b border-ivory/15 px-5 py-5">
        <NuxtLink :to="localePath('/admin')" class="block">
          <p class="font-serif text-xl font-semibold">Bali Haven</p>
          <p class="text-[10px] uppercase tracking-[0.2em] text-gold-300">Admin Console</p>
        </NuxtLink>
      </div>

      <!-- Nav -->
      <nav class="flex-1 space-y-1 px-3 py-4">
        <AdminNavLink
          v-for="link in navLinks"
          :key="link.to"
          :to="localePath(link.to)"
          :icon="link.icon"
          :label="$t(link.label)"
        />
      </nav>

      <!-- User -->
      <div class="border-t border-ivory/15 px-4 py-4">
        <div v-if="session?.data" class="flex items-center gap-3">
          <div class="flex size-9 items-center justify-center rounded-full bg-gold-400 text-xs font-semibold text-charcoal">
            {{ initials(session.data.user.name) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium text-ivory">{{ session.data.user.name }}</p>
            <p class="truncate text-xs text-ivory/50">{{ session.data.user.email }}</p>
          </div>
        </div>
        <button
          class="mt-3 flex w-full min-h-11 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm text-ivory/70 transition-colors hover:bg-ivory/10 hover:text-ivory"
          @click="logout"
        >
          <UIcon name="ph:sign-out-bold" class="size-4" />
          {{ $t('admin.logout') }}
        </button>
      </div>
    </aside>

    <!-- Main content -->
    <div class="flex min-h-screen flex-col">
      <!-- Mobile top bar -->
      <header class="sticky top-0 z-40 border-b border-sand-200 bg-ivory-soft/90 backdrop-blur-md lg:hidden">
        <div class="flex h-14 items-center justify-between px-4">
          <NuxtLink :to="localePath('/admin')" class="font-serif text-lg font-semibold text-jungle-800">
            Bali Haven <span class="text-[10px] uppercase tracking-widest text-gold-600">Admin</span>
          </NuxtLink>
          <USlideover v-model:open="mobileNavOpen">
            <UButton color="neutral" variant="ghost" size="sm" icon="ph:list-bold" class="icon-only !min-h-11" />
            <template #content>
              <div class="flex h-full flex-col bg-jungle-800 p-4 text-ivory">
                <p class="mb-4 font-serif text-lg">Navigation</p>
                <AdminNavLink
                  v-for="link in navLinks"
                  :key="link.to"
                  :to="localePath(link.to)"
                  :icon="link.icon"
                  :label="$t(link.label)"
                  dark
                  @click="mobileNavOpen = false"
                />
                <USeparator class="my-4 !bg-ivory/15" />
                <button class="flex min-h-11 items-center gap-2 px-3 text-ivory/70 hover:text-ivory" @click="logout">
                  <UIcon name="ph:sign-out-bold" class="size-4" /> {{ $t('admin.logout') }}
                </button>
              </div>
            </template>
          </USlideover>
        </div>
      </header>

      <!-- Page content -->
      <main class="flex-1 p-4 lg:p-8">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

const mobileNavOpen = ref(false)

// Fetch session once for the layout
const { data: session, refresh } = useFetch('/api/admin/session', { key: 'admin-session' })

const navLinks = [
  { to: '/admin', icon: 'ph:gauge-bold', label: 'admin.dashboard' },
  { to: '/admin/villas', icon: 'ph:house-bold', label: 'admin.villas' },
  { to: '/admin/bookings', icon: 'ph:calendar-check-bold', label: 'admin.bookings' },
  { to: '/', icon: 'ph:arrow-square-out-bold', label: 'admin.viewSite' },
] as const

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase()
}

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' })
  await refresh()
  navigateTo('/admin/login')
}
</script>
