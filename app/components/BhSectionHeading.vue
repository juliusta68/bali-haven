<template>
  <div class="mb-10 md:mb-14">
    <!-- Eyebrow -->
    <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>

    <!-- Title + optional action -->
    <div class="mt-2 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
      <component
        :is="titleTag"
        class="font-serif text-jungle-800"
        :class="titleClass"
      >
        <slot>{{ title }}</slot>
      </component>

      <slot name="action" />
    </div>

    <!-- Description -->
    <p
      v-if="description || $slots.description"
      class="mt-3 max-w-2xl text-base leading-relaxed text-muted"
    >
      <slot name="description">{{ description }}</slot>
    </p>

    <!-- Optional divider -->
    <div
      v-if="divider"
      class="mt-6 h-px w-12 bg-gold-400"
      aria-hidden="true"
    />
  </div>
</template>

<script setup lang="ts">
type TitleTag = 'h1' | 'h2' | 'h3' | 'h4'

const props = withDefaults(
  defineProps<{
    title?: string
    eyebrow?: string
    description?: string
    titleTag?: TitleTag
    divider?: boolean
  }>(),
  {
    titleTag: 'h2',
    divider: true,
  },
)

const titleClass = computed(() => ({
  h1: 'text-h1',
  h2: 'text-h2',
  h3: 'text-h3',
  h4: 'text-h4',
}[props.titleTag]))
</script>
