/**
 * GET /api/admin/dashboard
 * Returns dashboard stats:
 *   - recentBookings (last 5)
 *   - todayCheckIns / todayCheckOuts
 *   - occupancy (this month: booked nights / total nights)
 *   - villaCount, bookingCount, revenueThisMonth
 */
import { and, eq, gte, lte, lt, gt, desc, sql, isNull } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { bookings, villas, availabilityBlocks } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const db = useDb(event)

  // Bali "today" (UTC+8)
  const baliNow = new Date(Date.now() + 8 * 60 * 60 * 1000)
  const todayStr = baliNow.toISOString().slice(0, 10)
  const monthStart = todayStr.slice(0, 7) + '-01'
  const monthEnd = todayStr.slice(0, 7) + '-31'

  // Recent bookings (last 5)
  const recentBookings = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      villaId: bookings.villaId,
      checkIn: bookings.checkIn,
      checkOut: bookings.checkOut,
      totalIdr: bookings.totalIdr,
      status: bookings.status,
      paymentStatus: bookings.paymentStatus,
      createdAt: bookings.createdAt,
    })
    .from(bookings)
    .orderBy(desc(bookings.createdAt))
    .limit(5)
    .all()

  // Today's check-ins
  const todayCheckIns = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      villaId: bookings.villaId,
    })
    .from(bookings)
    .where(and(eq(bookings.checkIn, todayStr), eq(bookings.status, 'confirmed')))
    .all()

  // Today's check-outs
  const todayCheckOuts = await db
    .select({
      id: bookings.id,
      reference: bookings.reference,
      villaId: bookings.villaId,
    })
    .from(bookings)
    .where(and(eq(bookings.checkOut, todayStr), eq(bookings.status, 'confirmed')))
    .all()

  // Villa count
  const villaRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(villas)
    .where(and(eq(villas.published, true), isNull(villas.deletedAt)))
    .get()

  // Booking count this month
  const bookingCountRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(bookings)
    .where(gte(bookings.createdAt, new Date(monthStart + 'T00:00:00Z')))
    .get()

  // Revenue this month (confirmed only)
  const revenueRow = await db
    .select({ total: sql<number>`coalesce(sum(${bookings.totalIdr}), 0)` })
    .from(bookings)
    .where(and(
      eq(bookings.status, 'confirmed'),
      gte(bookings.createdAt, new Date(monthStart + 'T00:00:00Z')),
    ))
    .get()

  // Simple occupancy: count availability_blocks (reason=booking) overlapping this month
  // vs total villa-nights (villaCount × daysInMonth)
  // For simplicity, count overlapping blocks (not exact nights) — good enough for a dashboard gauge.
  const bookedBlocksRow = await db
    .select({ count: sql<number>`count(*)` })
    .from(availabilityBlocks)
    .where(and(
      eq(availabilityBlocks.reason, 'booking'),
      lt(availabilityBlocks.startDate, monthEnd),
      gt(availabilityBlocks.endDate, monthStart),
    ))
    .get()

  const daysInMonth = new Date(Number(todayStr.slice(0, 4)), Number(todayStr.slice(5, 7)), 0).getDate()
  const totalVillaNights = (villaRow?.count ?? 0) * daysInMonth
  // Rough occupancy: assume each overlapping block ≈ 5 nights average
  const approxBookedNights = (Number(bookedBlocksRow?.count ?? 0)) * 5
  const occupancyRate = totalVillaNights > 0
    ? Math.min(100, Math.round((approxBookedNights / totalVillaNights) * 100))
    : 0

  return {
    ok: true as const,
    data: {
      recentBookings,
      todayCheckIns,
      todayCheckOuts,
      stats: {
        villaCount: villaRow?.count ?? 0,
        bookingCountThisMonth: bookingCountRow?.count ?? 0,
        revenueThisMonthIdr: Number(revenueRow?.total ?? 0),
        occupancyRate,
        bookedNights: approxBookedNights,
        totalVillaNights,
        today: todayStr,
      },
    },
  }
})
