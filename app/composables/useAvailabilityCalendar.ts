/**
 * useAvailabilityCalendar — composable for the detail page calendar.
 * Tracks the current month, fetches /api/availability/calendar/:villaId, and
 * exposes prev/next month navigation.
 */
export function useAvailabilityCalendar(villaId: MaybeRefOrGetter<string>) {
  const villaIdRef = computed(() => toValue(villaId))

  // Bali "now" — used for the default month
  const baliNow = new Date(Date.now() + 8 * 60 * 60 * 1000)
  const currentMonth = ref(`${baliNow.toISOString().slice(0, 7)}`) // YYYY-MM

  function prevMonth() {
    const [y, m] = currentMonth.value.split('-').map(Number)
    const d = new Date(Date.UTC(y, m - 2, 1))
    currentMonth.value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
  }

  function nextMonth() {
    const [y, m] = currentMonth.value.split('-').map(Number)
    const d = new Date(Date.UTC(y, m, 1))
    currentMonth.value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
  }

  function canGoPrev() {
    const nowMonth = baliNow.toISOString().slice(0, 7)
    return currentMonth.value > nowMonth
  }

  const { data, pending, error, refresh } = useFetch(
    () => `/api/availability/calendar/${villaIdRef.value}`,
    {
      query: { month: currentMonth },
      transform: (res: { ok: boolean; data: any }) => res.data,
      default: () => null,
      watch: [currentMonth, villaIdRef],
    },
  )

  // ---- Calendar grid layout (6 rows × 7 cols, Sun-start) ----
  const grid = computed(() => {
    if (!data.value) return []
    const cells: Array<(typeof data.value.days)[number] | null> = []
    for (let i = 0; i < data.value.firstDayOfWeek; i++) cells.push(null)
    for (const day of data.value.days) cells.push(day)
    while (cells.length % 7 !== 0) cells.push(null)
    // Pad to 42 cells (6 weeks) for stable layout
    while (cells.length < 42) cells.push(null)
    return cells
  })

  const monthLabel = computed(() => {
    if (!currentMonth.value) return ''
    const [y, m] = currentMonth.value.split('-').map(Number)
    const date = new Date(Date.UTC(y, m - 1, 1))
    return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  })

  const weekdayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  return {
    currentMonth,
    monthLabel,
    weekdayLabels,
    data,
    grid,
    pending,
    error,
    refresh,
    prevMonth,
    nextMonth,
    canGoPrev,
  }
}
