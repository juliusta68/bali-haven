<template>
  <UButton
    color="neutral"
    variant="ghost"
    size="sm"
    :icon="isDark ? 'ph:moon-stars-bold' : 'ph:sun-bold'"
    :aria-label="isDark ? $t('nav.switchToLight') : $t('nav.switchToDark')"
    class="icon-only !min-h-11 !min-w-11 !px-2 !text-gold-600 hover:!text-gold-400"
    @click="toggle"
  />
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const colorMode = useColorMode()

const isDark = computed(() => colorMode.value === 'dark')

function toggle() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
}
</script>
