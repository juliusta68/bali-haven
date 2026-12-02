/**
 * Shared Zod schemas — single source of truth for validation.
 * Used by both server (server/api, server/utils) and client (forms, composables).
 */
import { z } from 'zod'

/** Locale enum — must stay in sync with shared/types.ts and i18n locale files. */
export const LocaleSchema = z.enum(['id', 'en'])

/** Currency enum — Bali Haven only supports IDR (integer). */
export const CurrencySchema = z.enum(['IDR'])

/** Booking date — YYYY-MM-DD, validated as a real calendar date in Bali time. */
export const DateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Invalid date')

/** Booking request — expanded in later phases. */
export const BookingRequestSchema = z.object({
  villaId: z.string().min(1),
  checkIn: DateKeySchema,
  checkOut: DateKeySchema,
  guests: z.object({
    adults: z.number().int().min(1).max(20),
    children: z.number().int().min(0).max(20),
    infants: z.number().int().min(0).max(10).default(0),
  }),
  guest: z.object({
    name: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(6).max(20),
    locale: LocaleSchema.default('id'),
  }),
  note: z.string().max(2000).optional(),
})

/** Money (integer IDR) — both client and server use this shape. */
export const MoneySchema = z.object({
  amount: z.number().int().nonnegative(),
  currency: CurrencySchema,
})

/** Paginated list response. */
export function paginated<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  })
}

export type BookingRequest = z.infer<typeof BookingRequestSchema>
export type Money = z.infer<typeof MoneySchema>
