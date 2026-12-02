/**
 * POST /api/admin/villas/[id]/images
 * Upload one or more images to R2, store metadata in villa_images.
 *
 * Constraints:
 *   - Accepted types: image/jpeg, image/png, image/webp, image/avif
 *   - Max size: 5 MB per file
 *   - Max 10 files per request
 *
 * R2 key format: villas/{villaId}/{nanoid}.{ext}
 */
import { nanoid } from 'nanoid'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { villaImages } from '#server/database/schema'

const MAX_SIZE = 5 * 1024 * 1024 // 5 MB
const MAX_FILES = 10
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return createError({ statusCode: 400, statusMessage: 'Missing villa id' })

  const cf = event.context.cloudflare
  const r2 = cf?.env?.R2 as R2Bucket | undefined
  if (!r2) {
    return createError({ statusCode: 500, statusMessage: 'R2 binding not configured' })
  }

  const formData = await readMultipartFormData(event)
  if (!formData) {
    return createError({ statusCode: 400, statusMessage: 'No multipart data' })
  }

  const files = formData.filter((f) => f.name === 'files' && f.type)
  if (files.length === 0) {
    return createError({ statusCode: 400, statusMessage: 'No files uploaded' })
  }
  if (files.length > MAX_FILES) {
    return createError({ statusCode: 400, statusMessage: `Max ${MAX_FILES} files per upload` })
  }

  // Determine current max position for this villa
  const db = useDb(event)
  const existing = await db.select().from(villaImages).where(eq(villaImages.villaId, id)).all()
  const maxPosition = existing.reduce((max, img) => Math.max(max, img.position), -1)
  const isFirstImage = existing.length === 0

  const results: Array<{ id: string; url: string; r2Key: string; position: number; isCover: boolean }> = []
  const errors: Array<{ filename: string; error: string }> = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]!
    const filename = file.filename || `file-${i}`
    const type = file.type!

    // Validate type
    if (!ALLOWED_TYPES.includes(type)) {
      errors.push({ filename, error: `Type ${type} not allowed (jpeg/png/webp/avif only)` })
      continue
    }

    // Validate size
    if (file.data.byteLength > MAX_SIZE) {
      errors.push({ filename, error: `File too large (${(file.data.byteLength / 1024 / 1024).toFixed(1)} MB > 5 MB)` })
      continue
    }

    // Upload to R2
    const ext = EXT_MAP[type] || 'bin'
    const r2Key = `villas/${id}/${nanoid(12)}.${ext}`
    await r2.put(r2Key, file.data, {
      httpMetadata: { contentType: type },
    })

    // Public URL — served via /api/media/[key] proxy or R2 custom domain later
    const siteUrl = (cf?.env?.PUBLIC_SITE_URL as string) || 'http://localhost:8787'
    const url = `${siteUrl}/api/media/${r2Key}`

    // Insert metadata
    const imgId = nanoid(12)
    const position = maxPosition + 1 + i
    const isCover = isFirstImage && i === 0

    await db.insert(villaImages).values({
      id: imgId,
      villaId: id,
      r2Key,
      url,
      altId: null,
      altEn: null,
      source: 'r2',
      unsplashId: null,
      unsplashUrl: null,
      photographerName: null,
      photographerUrl: null,
      width: null,
      height: null,
      position,
      isCover,
      createdAt: new Date(),
    })

    results.push({ id: imgId, url, r2Key, position, isCover })
  }

  return { ok: true as const, data: { uploaded: results, errors } }
})
