<template>
  <figure class="flex h-full flex-col rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6">
    <!-- Stars -->
    <div class="flex gap-0.5 text-gold-500">
      <UIcon
        v-for="i in testimonial.rating"
        :key="i"
        name="ph:star-fill"
        class="size-4"
      />
    </div>

    <!-- Title -->
    <p class="mt-4 font-serif text-lg text-charcoal">{{ testimonial.title }}</p>

    <!-- Body -->
    <blockquote class="mt-3 flex-1 text-sm leading-relaxed text-muted">
      "{{ testimonial.body }}"
    </blockquote>

    <!-- Author -->
    <figcaption class="mt-5 flex items-center gap-3 border-t border-sand-200 pt-4">
      <div
        class="flex size-10 shrink-0 items-center justify-center rounded-full bg-jungle-700 font-sans text-sm font-semibold text-ivory"
      >
        {{ testimonial.avatar }}
      </div>
      <div>
        <p class="font-sans text-sm font-semibold text-charcoal">{{ testimonial.name }}</p>
        <p class="text-xs text-muted">{{ testimonial.location }}</p>
      </div>
      <NuxtLink
        :to="localePath(`/villas/${testimonial.villaSlug}`)"
        class="ml-auto text-xs font-medium text-jungle-700 hover:text-jungle-500"
      >
        {{ $t('home.testimonialVilla') }} →
      </NuxtLink>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()

defineProps<{
  testimonial: {
    id: string
    name: string
    location: string
    rating: number
    villaSlug: string
    title: string
    body: string
    avatar: string
  }
}>()
</script>
