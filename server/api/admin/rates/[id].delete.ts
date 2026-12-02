/** DELETE /api/admin/rates/[id] — delete a seasonal rate. */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { seasonalRates } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing rate id' })

  const db = useDb(event)
  await db.delete(seasonalRates).where(eq(seasonalRates.id, id))

  return { ok: true as const }
})
