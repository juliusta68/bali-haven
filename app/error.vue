<template>
  <div class="flex min-h-screen flex-col bg-ivory text-charcoal">
    <BhNavbar />
    <main class="flex flex-1 items-center justify-center px-6 py-24">
      <div class="text-center">
        <p class="eyebrow">{{ code }}</p>
        <h1 class="mt-4 font-serif text-5xl text-jungle-900 md:text-6xl">
          {{ title }}
        </h1>
        <p v-if="description" class="mx-auto mt-4 max-w-md text-base text-muted">
          {{ description }}
        </p>
        <UButton
          class="mt-8"
          color="primary"
          variant="solid"
          size="lg"
          :label="$t('common.retry')"
          icon="ph:arrow-left-bold"
          @click="handleClear"
        />
      </div>
    </main>
    <BhFooter />
  </div>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { t: $t } = useI18n()

const code = computed(() => String(props.error.statusCode || 500))
const title = computed(() =>
  props.error.statusCode === 404
    ? $t('error.notFoundTitle')
    : $t('error.genericTitle'),
)
const description = computed(() =>
  props.error.statusCode === 404
    ? $t('error.notFoundDescription')
    : $t('error.genericDescription'),
)

function handleClear() {
  clearError({ redirect: '/' })
}

useSeoMeta({
  title: () => `${code.value} — Bali Haven`,
})
</script>
