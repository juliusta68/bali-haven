/**
 * Cron handler — runs nightly at 08:00 Asia/Makassar (UTC 00:00).
 * Expanded in later phases: send booking reminders, sync prices, etc.
 */
export default defineScheduledEventHandler(async (event) => {
  const env = event.context.cloudflare?.env
  console.log('[cron] daily-booking-reminder fired', {
    env: env?.ENVIRONMENT,
    at: new Date().toISOString(),
  })
  return { ok: true }
})
