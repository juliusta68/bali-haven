/**
 * DELETE /api/admin/villas/[id]
 * Soft-delete a villa (sets deleted_at). Does NOT cascade — images/rates stay
 * for potential restore. Hard delete only via DB migration.
 */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villas } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing id' })

  const db = useDb(event)
  await db.update(villas)
    .set({ deletedAt: new Date(), published: false, updatedAt: new Date() })
    .where(eq(villas.id, id))

  return { ok: true as const }
})
