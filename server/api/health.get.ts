/**
 * GET /api/health
 * Verifies Worker boots, bindings are wired, and D1 is reachable.
 */
import { useDb } from '#server/database/client'
import { villas, areas, amenities } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const cf = event.context.cloudflare
  const env = cf?.env as Record<string, unknown> | undefined

  let dbStats: { villas: number; areas: number; amenities: number } | { error: string }
  try {
    const db = useDb(event)
    const [v, a, am] = await Promise.all([
      db.select({ count: villas.id }).from(villas).all(),
      db.select({ count: areas.id }).from(areas).all(),
      db.select({ count: amenities.id }).from(amenities).all(),
    ])
    dbStats = {
      villas: v.length,
      areas: a.length,
      amenities: am.length,
    }
  } catch (e) {
    dbStats = { error: (e as Error).message }
  }

  return {
    ok: true,
    service: 'bali-haven',
    timestamp: new Date().toISOString(),
    baliTime: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' }),
    environment: env?.ENVIRONMENT ?? 'unknown',
    bindings: {
      DB: !!env?.DB,
      R2: !!env?.R2,
      KV: !!env?.KV,
    },
    db: dbStats,
  }
})
