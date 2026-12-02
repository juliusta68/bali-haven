/**
 * useBookingFlow — multi-step booking state, persisted to sessionStorage.
 *
 * Steps:
 *   1. dates  — check-in/out + guests
 *   2. guest  — name, email, phone
 *   3. review — summary + initiate payment
 *
 * State is keyed by villa slug so multiple villas don't collide.
 */
import { z } from 'zod'

export const GuestSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  country: z.string().optional(),
})

export interface BookingFlowState {
  villaSlug: string
  villaId: string
  villaName: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  infants: number
  guest: {
    name: string
    email: string
    phone: string
    country?: string
  }
  notes?: string
}

export function useBookingFlow(villaSlug: string) {
  const STORAGE_KEY = computed(() => `bh-booking:${villaSlug}`)

  // ---- Load from sessionStorage ----
  const state = reactive<BookingFlowState>({
    villaSlug,
    villaId: '',
    villaName: '',
    checkIn: '',
    checkOut: '',
    adults: 2,
    children: 0,
    infants: 0,
    guest: { name: '', email: '', phone: '', country: '' },
    notes: '',
  })

  function loadFromStorage() {
    if (!import.meta.client) return
    const raw = sessionStorage.getItem(STORAGE_KEY.value)
    if (raw) {
      try {
        const parsed = JSON.parse(raw)
        Object.assign(state, parsed)
      } catch { /* ignore corrupt state */ }
    }
  }

  function persist() {
    if (!import.meta.client) return
    sessionStorage.setItem(STORAGE_KEY.value, JSON.stringify(state))
  }

  // Auto-persist on any state change
  watch(state, persist, { deep: true })

  // Load on mount
  onMounted(loadFromStorage)

  // ---- Validation per step ----
  const step1Valid = computed(() =>
    state.checkIn && state.checkOut && state.checkOut > state.checkIn && state.adults >= 1,
  )

  const step2Valid = computed(() => {
    const r = GuestSchema.safeParse(state.guest)
    return r.success
  })

  // ---- Pricing fetch (reactive to dates + guests) ----
  const canFetchPricing = computed(() =>
    state.villaId && state.checkIn && state.checkOut && state.checkOut > state.checkIn,
  )

  const { data: pricing, pending: pricingPending, error: pricingError, refresh: refreshPricing } = useFetch(
    () => `/api/pricing/${state.villaId}`,
    {
      query: computed(() => ({
        checkIn: state.checkIn,
        checkOut: state.checkOut,
        adults: state.adults,
        children: state.children,
        infants: state.infants,
      })),
      transform: (r: any) => r.data,
      default: () => null,
      immediate: false,
      watch: [() => [state.checkIn, state.checkOut, state.adults, state.children]],
    },
  )

  function setStep1(data: { checkIn: string; checkOut: string; adults: number; children: number; infants: number }) {
    state.checkIn = data.checkIn
    state.checkOut = data.checkOut
    state.adults = data.adults
    state.children = data.children
    state.infants = data.infants
  }

  function setStep2(data: { name: string; email: string; phone: string; country?: string }) {
    state.guest.name = data.name
    state.guest.email = data.email
    state.guest.phone = data.phone
    state.guest.country = data.country
  }

  function reset() {
    state.checkIn = ''
    state.checkOut = ''
    state.adults = 2
    state.children = 0
    state.infants = 0
    state.guest = { name: '', email: '', phone: '', country: '' }
    state.notes = ''
    if (import.meta.client) sessionStorage.removeItem(STORAGE_KEY.value)
  }

  return {
    state,
    step1Valid,
    step2Valid,
    pricing,
    pricingPending,
    pricingError,
    refreshPricing,
    setStep1,
    setStep2,
    reset,
    canFetchPricing,
  }
}
