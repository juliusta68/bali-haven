/** DELETE /api/admin/blocks/[id] — delete an availability block. */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { availabilityBlocks } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing block id' })

  const db = useDb(event)
  await db.delete(availabilityBlocks).where(eq(availabilityBlocks.id, id))

  return { ok: true as const }
})
