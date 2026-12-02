<template>
  <div class="flex min-h-screen items-center justify-center bg-jungle-800 px-4 py-12">
    <div class="w-full max-w-sm">
      <!-- Brand -->
      <div class="text-center">
        <p class="font-serif text-3xl font-semibold text-ivory">Bali Haven</p>
        <p class="mt-1 text-xs uppercase tracking-[0.25em] text-gold-300">Admin Console</p>
      </div>

      <!-- Login card -->
      <div class="mt-8 rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6 shadow-[var(--shadow-lg)]">
        <h1 class="font-serif text-xl text-jungle-900">{{ $t('admin.loginTitle') }}</h1>
        <p class="mt-1 text-sm text-muted">{{ $t('admin.loginDesc') }}</p>

        <form class="mt-6 space-y-4" @submit.prevent="onLogin">
          <UFormField :label="$t('admin.email')">
            <UInput
              v-model="form.email"
              type="email"
              placeholder="admin@bali-haven.id"
              icon="ph:envelope-bold"
              class="w-full"
              required
              autocomplete="email"
            />
          </UFormField>

          <UFormField :label="$t('admin.password')">
            <UInput
              v-model="form.password"
              type="password"
              placeholder="••••••••"
              icon="ph:lock-bold"
              class="w-full"
              required
              autocomplete="current-password"
            />
          </UFormField>

          <UAlert
            v-if="error"
            color="error"
            variant="soft"
            icon="ph:warning-circle-bold"
            :title="$t('admin.loginFailed')"
            :description="error"
          />

          <UButton
            type="submit"
            color="primary"
            variant="solid"
            size="lg"
            :label="$t('admin.signIn')"
            icon="ph:sign-in-bold"
            class="w-full"
            :loading="loading"
          />
        </form>
      </div>

      <p class="mt-6 text-center text-xs text-ivory/40">
        {{ $t('admin.protectedArea') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

definePageMeta({ layout: false })

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const error = ref('')

async function onLogin() {
  loading.value = true
  error.value = ''
  try {
    const res = await $fetch('/api/admin/login', {
      method: 'POST',
      body: form,
    }) as any
    if (res.ok) {
      navigateTo(localePath('/admin'))
    } else {
      error.value = res.error?.message || $t('admin.loginFailed')
    }
  } catch (e: any) {
    error.value = e?.data?.error?.message || $t('admin.loginFailed')
  } finally {
    loading.value = false
  }
}

useSeoMeta({ title: () => `${$t('admin.loginTitle')} — Bali Haven` })
</script>
