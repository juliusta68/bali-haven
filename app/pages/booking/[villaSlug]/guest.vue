<template>
  <div class="container-editorial py-12 lg:py-16">
    <BhStepper :current="2" />

    <div class="mt-8 max-w-2xl">
      <BhSectionHeading
        :eyebrow="$t('booking.step2Eyebrow')"
        :title="$t('booking.step2Title')"
        :description="$t('booking.step2Desc')"
        :divider="false"
      />

      <form class="mt-6 space-y-4" @submit.prevent="goToStep3">
        <div class="grid gap-4 sm:grid-cols-2">
          <UFormField :label="$t('booking.guestName')" required>
            <UInput
              v-model="form.name"
              :placeholder="$t('booking.guestNamePlaceholder')"
              icon="ph:user-bold"
              class="w-full"
              required
            />
          </UFormField>
          <UFormField :label="$t('booking.country')">
            <UInput
              v-model="form.country"
              :placeholder="$t('booking.countryPlaceholder')"
              icon="ph:globe-bold"
              class="w-full"
            />
          </UFormField>
        </div>

        <UFormField :label="$t('booking.email')" required>
          <UInput
            v-model="form.email"
            type="email"
            :placeholder="$t('booking.emailPlaceholder')"
            icon="ph:envelope-bold"
            class="w-full"
            required
          />
        </UFormField>

        <UFormField :label="$t('booking.phone')" required>
          <UInput
            v-model="form.phone"
            type="tel"
            :placeholder="$t('booking.phonePlaceholder')"
            icon="ph:phone-bold"
            class="w-full"
            required
          />
        </UFormField>

        <UAlert
          color="info"
          variant="soft"
          icon="ph:info-bold"
          :title="$t('booking.emailUsedTitle')"
          :description="$t('booking.emailUsedDesc')"
        />

        <div class="flex items-center justify-between pt-4">
          <UButton
            color="neutral"
            variant="ghost"
            size="md"
            :label="$t('booking.prevStep')"
            icon="ph:arrow-left-bold"
            :to="localePath(`/booking/${villaSlug}`)"
          />
          <UButton
            type="submit"
            color="primary"
            variant="solid"
            size="lg"
            :label="$t('booking.nextStep')"
            icon="ph:arrow-right-bold"
            trailing
            :disabled="!canProceed"
          />
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { z } from 'zod'
const { t: $t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()

const villaSlug = computed(() => route.params.villaSlug as string)
const flow = useBookingFlow(villaSlug.value)

const form = reactive({
  name: flow.state.guest.name || '',
  email: flow.state.guest.email || '',
  phone: flow.state.guest.phone || '',
  country: flow.state.guest.country || '',
})

const GuestSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
})

const canProceed = computed(() => GuestSchema.safeParse(form).success)

function goToStep3() {
  flow.setStep2(form)
  navigateTo(localePath(`/booking/${villaSlug}/review`))
}

useSeoMeta({ title: () => `${$t('booking.step2Title')} — Bali Haven` })
</script>
