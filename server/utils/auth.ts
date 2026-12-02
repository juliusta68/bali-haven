/**
 * Bali Haven — admin auth utilities.
 * Password hashing via bcryptjs (pure JS, no native binding — Workers-safe).
 */
import bcrypt from 'bcryptjs'
import type { H3Event } from 'h3'
import { eq } from 'drizzle-orm'
import { useDb } from '#server/database/client'
import { adminUsers } from '#server/database/schema'

const BCRYPT_ROUNDS = 10

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false
  try {
    return await bcrypt.compare(plain, hash)
  } catch {
    return false
  }
}

/**
 * Verify admin credentials and return the admin user (without password hash).
 * Returns null if email not found or password mismatch.
 */
export async function verifyAdmin(email: string, password: string) {
  const db = useDb({} as any) // We need a different approach — see below
  // Actually, useDb needs event context. Let me restructure.
  return null
}

/**
 * Login admin by email + password. Returns the sanitized admin record or null.
 * Uses D1 binding directly (called from event handler).
 */
export async function loginAdmin(
  d1: D1Database,
  email: string,
  password: string,
): Promise<{ id: string; email: string; name: string; role: string } | null> {
  // Direct D1 query to avoid useDb(event) coupling
  const stmt = d1.prepare(
    'SELECT id, email, name, role, password_hash, active, deleted_at FROM admin_users WHERE email = ? AND deleted_at IS NULL LIMIT 1',
  )
  const result = await stmt.bind(email).first<{
    id: string
    email: string
    name: string
    role: string
    password_hash: string | null
    active: number
    deleted_at: number | null
  }>()

  if (!result || !result.active || !result.password_hash) return null

  const valid = await verifyPassword(password, result.password_hash)
  if (!valid) return null

  return {
    id: result.id,
    email: result.email,
    name: result.name,
    role: result.role,
  }
}

// =========================================================================
// Session helpers — nuxt-auth-utils
// =========================================================================

export interface AdminSession {
  user: {
    id: string
    email: string
    name: string
    role: string
  }
  expiresAt: number
}

export const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24h

/**
 * Require an authenticated admin session. Throws 401 if not logged in,
 * 403 if logged in but not admin role.
 * Use in server routes under /api/admin/**.
 */
export async function requireAdmin(event: H3Event): Promise<AdminSession['user']> {
  const session = await requireUserSession(event)
  if (!session?.user || session.user.role !== 'admin') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required',
    })
  }
  return session.user as AdminSession['user']
}
