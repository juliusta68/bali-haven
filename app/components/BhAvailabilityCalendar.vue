<template>
  <div data-testid="bh-availabilitycalendar">
    <!-- Calendar header -->
    <div class="flex items-center justify-between">
      <div>
        <p class="font-serif text-lg text-charcoal">{{ calendar.monthLabel.value }}</p>
        <p class="text-xs text-muted">{{ $t('villa.calendarHint') }}</p>
      </div>
      <div class="flex gap-1">
        <button
          type="button"
          class="icon-only rounded-[var(--radius-sm)] border border-sand-200 text-charcoal-soft hover:bg-ivory-deep disabled:opacity-40"
          :disabled="!calendar.canGoPrev()"
          :aria-label="$t('villa.prevMonth')"
          @click="calendar.prevMonth"
        >
          <UIcon name="ph:caret-left-bold" class="size-4" />
        </button>
        <button
          type="button"
          class="icon-only rounded-[var(--radius-sm)] border border-sand-200 text-charcoal-soft hover:bg-ivory-deep"
          :aria-label="$t('villa.nextMonth')"
          @click="calendar.nextMonth"
        >
          <UIcon name="ph:caret-right-bold" class="size-4" />
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="calendar.pending.value" class="mt-4 grid grid-cols-7 gap-1">
      <div
        v-for="i in 42"
        :key="i"
        class="aspect-square rounded-[var(--radius-sm)] bg-sand-100 animate-pulse"
      />
    </div>

    <!-- Calendar grid -->
    <div v-else-if="calendar.data.value" class="mt-4">
      <!-- Weekday header -->
      <div class="mb-1 grid grid-cols-7 gap-1">
        <div
          v-for="day in calendar.weekdayLabels"
          :key="day"
          class="text-center text-[10px] font-semibold uppercase tracking-wider text-muted"
        >
          {{ day }}
        </div>
      </div>

      <!-- Days -->
      <div class="grid grid-cols-7 gap-1">
        <button
          v-for="(day, i) in calendar.grid.value"
          :key="i"
          type="button"
          class="aspect-square rounded-[var(--radius-sm)] border text-center transition-colors"
          :class="dayCellClass(day)"
          :disabled="!day || !day.available"
          @click="day && day.available && $emit('select', day)"
        >
          <template v-if="day">
            <div class="text-xs font-medium" :class="day.isToday ? 'text-jungle-700' : ''">
              {{ day.day }}
            </div>
            <div v-if="day.available" class="mt-0.5 text-[9px] text-muted">
              {{ formatIDRShort(day.priceIdr) }}
            </div>
            <div v-else-if="!day.isPast" class="mt-0.5 text-[9px] text-red-500">
              ✕
            </div>
          </template>
        </button>
      </div>

      <!-- Legend -->
      <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted">
        <span class="inline-flex items-center gap-1">
          <span class="size-2 rounded-full bg-jungle-500" /> {{ $t('villa.legendAvailable') }}
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="size-2 rounded-full bg-red-400" /> {{ $t('villa.legendBlocked') }}
        </span>
        <span class="inline-flex items-center gap-1">
          <span class="size-2 rounded-full bg-sand-300" /> {{ $t('villa.legendPast') }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatIDR } from '#shared/utils'

const { t: $t } = useI18n()

defineProps<{
  calendar: ReturnType<typeof useAvailabilityCalendar>
}>()

defineEmits<{ select: [day: any] }>()

function dayCellClass(day: any) {
  if (!day) return 'border-transparent'
  if (day.isPast) return 'border-sand-100 bg-sand-50 text-muted opacity-50'
  if (!day.available) return 'border-red-200 bg-red-50 cursor-not-allowed'
  return 'border-sand-200 bg-ivory-soft hover:border-jungle-600 hover:bg-jungle-50 cursor-pointer'
}

function formatIDRShort(amount: number) {
  // Show as "1.2 jt" for compactness in calendar cells
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 0 : 1)} jt`
  }
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}rb`
  return String(amount)
}
</script>
