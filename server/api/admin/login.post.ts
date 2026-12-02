/**
 * POST /api/admin/login
 * Email + password login. Rate limited (5 attempts/min/IP via KV).
 * On success, sets a session cookie via nuxt-auth-utils.
 */
import { z } from 'zod'
import { loginAdmin, ADMIN_SESSION_TTL_MS } from '#server/utils/auth'
import { enforceRateLimit } from '#server/utils/rateLimit'

const BodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
})

export default defineEventHandler(async (event) => {
  // ---- Rate limit: 5 login attempts per minute per IP ----
  const cf = event.context.cloudflare
  const kv = cf?.env?.KV as KVNamespace | undefined
  if (kv) {
    const allowed = await enforceRateLimit(event, kv, 'admin-login', 5, 60)
    if (!allowed) {
      return {
        ok: false as const,
        error: { code: 'rate_limited', message: 'Too many login attempts. Try again in a minute.' },
      }
    }
  }

  // ---- Validate body ----
  const parsed = BodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    return { ok: false as const, error: { code: 'invalid_body', message: 'Invalid email or password' } }
  }

  const { email, password } = parsed.data
  const d1 = cf?.env?.DB as D1Database | undefined
  if (!d1) {
    setResponseStatus(event, 500)
    return { ok: false as const, error: { code: 'db_unavailable', message: 'Database not configured' } }
  }

  // ---- Verify credentials ----
  const admin = await loginAdmin(d1, email, password)
  if (!admin) {
    setResponseStatus(event, 401)
    return { ok: false as const, error: { code: 'invalid_credentials', message: 'Invalid email or password' } }
  }

  // ---- Set session ----
  const expiresAt = Date.now() + ADMIN_SESSION_TTL_MS
  await setUserSession(event, {
    user: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
    expiresAt,
  })

  return {
    ok: true as const,
    data: {
      user: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
      expiresAt,
    },
  }
})
