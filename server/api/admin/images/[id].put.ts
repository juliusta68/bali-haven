/**
 * PUT /api/admin/images/[id]
 * Update image metadata (alt text, position, isCover).
 */
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villaImages } from '#server/database/schema'

const BodySchema = z.object({
  altId: z.string().max(300).optional(),
  altEn: z.string().max(300).optional(),
  position: z.number().int().min(0).optional(),
  isCover: z.boolean().optional(),
})

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing image id' })

  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) return createError({ statusCode: 400, statusMessage: parsed.error.message })
  const input = parsed.data

  const db = useDb(event)

  // If setting isCover=true, unset other covers for the same villa
  if (input.isCover === true) {
    const img = await db.select().from(villaImages).where(eq(villaImages.id, id)).get()
    if (img) {
      await db.update(villaImages)
        .set({ isCover: false })
        .where(eq(villaImages.villaId, img.villaId))
    }
  }

  const updateData: Record<string, any> = {}
  if (input.altId !== undefined) updateData.altId = input.altId
  if (input.altEn !== undefined) updateData.altEn = input.altEn
  if (input.position !== undefined) updateData.position = input.position
  if (input.isCover !== undefined) updateData.isCover = input.isCover

  if (Object.keys(updateData).length > 0) {
    await db.update(villaImages).set(updateData).where(eq(villaImages.id, id))
  }

  return { ok: true as const }
})
