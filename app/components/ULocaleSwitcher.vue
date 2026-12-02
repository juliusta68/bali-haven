<template>
  <UDropdownMenu
    :items="items"
    :ui="{ content: 'min-w-44 bg-ivory-soft border border-sand-200 rounded-[var(--radius-md)] shadow-[var(--shadow-lg)] overflow-hidden py-1' }"
  >
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      :label="uppercase(locale)"
      :aria-label="$t('nav.language')"
      class="icon-only !min-h-11 !min-w-11 !px-2 font-sans text-xs font-semibold tracking-wider text-charcoal-soft hover:!text-jungle-700"
    >
      <template #trailing>
        <UIcon name="ph:globe-bold" class="size-4 text-gold-600" />
      </template>
    </UButton>
  </UDropdownMenu>
</template>

<script setup lang="ts">
const { t: $t, locale, locales, setLocale } = useI18n()

const items = computed(() =>
  (locales.value as Array<{ code: string; name: string }>).map((l) => ({
    label: l.name,
    icon: l.code === locale.value ? 'ph:check-circle-fill' : 'ph:circle-bold',
    onSelect: () => setLocale(l.code as 'id' | 'en'),
    class: l.code === locale.value
      ? 'bg-ivory-deep text-jungle-800 font-semibold'
      : 'text-charcoal-soft',
  })),
)

function uppercase(s: string) {
  return s.toUpperCase()
}
</script>
