<template>
  <form
    class="glass rounded-[var(--radius-lg)] border border-sand-200 p-2 shadow-[var(--shadow-md)]"
    data-testid="bh-searchbar"
    @submit.prevent="onSearch"
  >
    <div class="grid gap-2 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-stretch">
      <!-- Area select -->
      <UFormField
        :label="$t('search.areaLabel')"
        class="min-w-0"
        :ui="{ label: '!text-eyebrow !mb-1 !text-gold-600' }"
      >
        <USelectMenu
          v-model="area"
          :items="areaOptions"
          :placeholder="$t('search.areaPlaceholder')"
          icon="ph:map-pin-bold"
          class="w-full"
        />
      </UFormField>

      <!-- Check-in -->
      <UFormField
        :label="$t('search.checkInLabel')"
        :ui="{ label: '!text-eyebrow !mb-1 !text-gold-600' }"
      >
        <UInput
          v-model="checkIn"
          type="date"
          icon="ph:calendar-blank-bold"
          class="w-full"
          :min="today"
        />
      </UFormField>

      <!-- Check-out -->
      <UFormField
        :label="$t('search.checkOutLabel')"
        :ui="{ label: '!text-eyebrow !mb-1 !text-gold-600' }"
      >
        <UInput
          v-model="checkOut"
          type="date"
          icon="ph:calendar-x-bold"
          class="w-full"
          :min="minCheckOut"
        />
      </UFormField>

      <!-- Guests -->
      <UFormField
        :label="$t('search.guestsLabel')"
        :ui="{ label: '!text-eyebrow !mb-1 !text-gold-600' }"
      >
        <USelectMenu
          v-model="guests"
          :items="guestOptions"
          icon="ph:users-bold"
          class="w-full"
        />
      </UFormField>

      <!-- Submit -->
      <UButton
        type="submit"
        color="primary"
        variant="solid"
        size="lg"
        :label="$t('search.cta')"
        icon="ph:magnifying-glass-bold"
        class="md:self-end"
        trailing
      />
    </div>
  </form>
</template>

<script setup lang="ts">
const { t: $t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()

const today = new Date().toISOString().slice(0, 10)
const minCheckOut = computed(() => {
  if (!checkIn.value) return today
  const d = new Date(checkIn.value)
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
})

const area = ref<string | undefined>(undefined)
const checkIn = ref('')
const checkOut = ref('')
const guests = ref('2')

const areaOptions = computed(() => [
  { label: $t('search.anyArea'), value: '' },
  { label: 'Canggu', value: 'canggu' },
  { label: 'Seminyak', value: 'seminyak' },
  { label: 'Ubud', value: 'ubud' },
  { label: 'Uluwatu', value: 'uluwatu' },
  { label: 'Nusa Dua', value: 'nusa-dua' },
  { label: 'Sanur', value: 'sanur' },
])

const guestOptions = computed(() => [
  { label: $t('search.guests1'), value: '1' },
  { label: $t('search.guests2'), value: '2' },
  { label: $t('search.guests4'), value: '4' },
  { label: $t('search.guests6'), value: '6' },
  { label: $t('search.guests8'), value: '8' },
  { label: $t('search.guests10plus'), value: '10' },
])

function onSearch() {
  const query: Record<string, string> = {}
  if (area.value) query.area = area.value
  if (checkIn.value) query.availableFrom = checkIn.value
  if (checkOut.value) query.availableTo = checkOut.value
  if (guests.value && guests.value !== '1') query.guestsMin = guests.value
  router.push(localePath('/villas') + '?' + new URLSearchParams(query).toString())
}
</script>
