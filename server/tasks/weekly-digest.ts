/**
 * Cron handler — runs every Monday 02:00 Asia/Makassar (Sunday 18:00 UTC).
 * Expanded in later phases: weekly booking digest for owners.
 */
export default defineScheduledEventHandler(async (event) => {
  const env = event.context.cloudflare?.env
  console.log('[cron] weekly-digest fired', {
    env: env?.ENVIRONMENT,
    at: new Date().toISOString(),
  })
  return { ok: true }
})
