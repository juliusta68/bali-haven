/**
 * DELETE /api/admin/images/[id]
 * Delete image from D1 + R2.
 */
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villaImages } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing image id' })

  const db = useDb(event)
  const img = await db.select().from(villaImages).where(eq(villaImages.id, id)).get()
  if (!img) return createError({ statusCode: 404, statusMessage: 'Image not found' })

  // Delete from R2 if it's an R2-hosted image
  if (img.r2Key && img.source === 'r2') {
    const cf = event.context.cloudflare
    const r2 = cf?.env?.R2 as R2Bucket | undefined
    if (r2) {
      await r2.delete(img.r2Key)
    }
  }

  // Delete from DB
  await db.delete(villaImages).where(eq(villaImages.id, id))

  return { ok: true as const }
})
