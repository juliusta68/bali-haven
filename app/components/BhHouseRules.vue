<template>
  <div class="rounded-[var(--radius-lg)] border border-sand-200 bg-ivory-soft p-6" data-testid="bh-houserules">
    <p class="eyebrow !text-gold-600">{{ $t('villa.houseRules') }}</p>
    <p class="mt-2 font-serif text-xl text-charcoal">{{ $t('villa.houseRulesTitle') }}</p>

    <div class="mt-5 grid gap-5 sm:grid-cols-2">
      <!-- Check-in / out -->
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.checkInOut') }}</p>
        <div class="mt-2 flex items-center gap-3 text-sm">
          <UIcon name="ph:door-bold" class="size-5 text-jungle-600" />
          <div>
            <p class="text-charcoal-soft">{{ $t('villa.checkIn') }}: <strong>14:00</strong></p>
            <p class="text-charcoal-soft">{{ $t('villa.checkOut') }}: <strong>11:00</strong></p>
          </div>
        </div>
      </div>

      <!-- Smoking -->
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.smoking') }}</p>
        <div class="mt-2 flex items-center gap-3 text-sm">
          <UIcon name="ph:cigarette-slash-bold" class="size-5 text-jungle-600" />
          <p class="text-charcoal-soft">{{ $t('villa.noSmoking') }}</p>
        </div>
      </div>

      <!-- Pets -->
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.pets') }}</p>
        <div class="mt-2 flex items-center gap-3 text-sm">
          <UIcon name="ph:paw-bold" class="size-5 text-jungle-600" />
          <p class="text-charcoal-soft">{{ $t('villa.noPets') }}</p>
        </div>
      </div>

      <!-- Parties -->
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.parties') }}</p>
        <div class="mt-2 flex items-center gap-3 text-sm">
          <UIcon name="ph:confetti-bold" class="size-5 text-jungle-600" />
          <p class="text-charcoal-soft">{{ $t('villa.noParties') }}</p>
        </div>
      </div>
    </div>

    <!-- Cancellation policy -->
    <div class="mt-5 border-t border-sand-200 pt-5">
      <p class="text-xs font-semibold uppercase tracking-wider text-muted">{{ $t('villa.cancellation') }}</p>
      <p class="mt-2 text-sm text-muted">{{ $t('villa.cancellationPolicy') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
</script>
