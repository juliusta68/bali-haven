/**
 * GET /api/admin/bookings?status=pending|confirmed|completed|cancelled|expired&page=1&pageSize=20
 * List all bookings for admin table.
 */
import { z } from 'zod'
import { eq, desc, and, sql } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, villas, villaTranslations, guests } from '#server/database/schema'

const QuerySchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'expired', 'all']).default('all'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
})

export default defineEventHandler(async (event) => {
  const parsed = QuerySchema.safeParse(getQuery(event))
  if (!parsed.success) return createError({ statusCode: 400, statusMessage: parsed.error.message })
  const q = parsed.data
  const { locale } = getQuery(event)
  const loc = locale === 'en' ? 'en' : 'id'

  const db = useDb(event)
  const offset = (q.page - 1) * q.pageSize

  // Build WHERE
  const conds = []
  if (q.status !== 'all') {
    conds.push(eq(bookings.status, q.status))
  }
  const where = conds.length > 0 ? and(...conds) : undefined

  const rows = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      villaId: bookings.villaId,
      villaSlug: villas.slug,
      checkIn: bookings.checkIn,
      checkOut: bookings.checkOut,
      nights: bookings.nights,
      adults: bookings.adults,
      children: bookings.children,
      totalIdr: bookings.totalIdr,
      status: bookings.status,
      paymentStatus: bookings.paymentStatus,
      createdAt: bookings.createdAt,
      guestName: guests.name,
      guestEmail: guests.email,
      villaName: villaTranslations.name,
    })
    .from(bookings)
    .leftJoin(villas, eq(bookings.villaId, villas.id))
    .leftJoin(villaTranslations, eq(villaTranslations.villaId, villas.id))
    .leftJoin(guests, eq(bookings.guestId, guests.id))
    .where(where)
    .orderBy(desc(bookings.createdAt))
    .limit(q.pageSize)
    .offset(offset)
    .all()

  // Dedupe (leftJoin translations may dup)
  const seen = new Set<string>()
  const items = rows.filter((r) => {
    if (seen.has(r.id)) return false
    seen.add(r.id)
    return true
  })

  const totalRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(bookings)
    .where(where)
    .get()

  return {
    ok: true as const,
    data: { items, total: totalRow?.count ?? 0, page: q.page, pageSize: q.pageSize },
  }
})
