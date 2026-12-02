<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-transform duration-[var(--duration-base)] [transition-timing-function:var(--ease-luxury)]"
      leave-active-class="transition-transform duration-[var(--duration-base)] [transition-timing-function:var(--ease-luxury)]"
      enter-from-class="translate-y-full"
      leave-to-class="translate-y-full"
    >
      <div v-if="open" class="fixed inset-x-0 bottom-0 z-50 lg:hidden" data-testid="bh-bottomsheet">
        <!-- Backdrop -->
        <div class="fixed inset-0 -z-10 bg-charcoal/50 backdrop-blur-sm" @click="$emit('close')" />

        <!-- Sheet -->
        <div class="rounded-t-[var(--radius-xl)] border-t border-sand-200 bg-ivory-soft shadow-[var(--shadow-xl)]">
          <!-- Drag handle -->
          <div class="flex justify-center pt-2">
            <div class="h-1 w-12 rounded-full bg-sand-300" />
          </div>

          <!-- Collapsed summary bar -->
          <div class="flex items-center justify-between px-5 py-3" @click="expanded = !expanded">
            <div>
              <p class="font-serif text-lg text-jungle-800">{{ formatIDR(pricePerNight) }}</p>
              <p class="text-xs text-muted">{{ $t('common.perNight') }}</p>
            </div>
            <UButton
              color="primary"
              variant="solid"
              size="sm"
              :label="expanded ? $t('common.close') : $t('booking.selectDates')"
              :icon="expanded ? 'ph:x-bold' : 'ph:calendar-bold'"
            />
          </div>

          <!-- Expanded content -->
          <div v-if="expanded" class="border-t border-sand-200 px-5 py-4">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const props = defineProps<{
  open: boolean
  pricePerNight: number
}>()

const emit = defineEmits<{ close: [] }>()

const expanded = ref(false)

// Reset expanded when sheet closes
watch(() => props.open, (v) => {
  if (!v) expanded.value = false
})
</script>
