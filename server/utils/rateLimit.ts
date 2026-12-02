/**
 * Bali Haven — KV-based sliding-window rate limiter.
 *
 * Uses Cloudflare KV with a simple counter approach:
 *   Key:   rl:{scope}:{identifier}:{windowKey}
 *   Value: count
 *   TTL:   window seconds
 *
 * The window key is the floor of (now / windowSec) so each request in the
 * same window increments the same key. KV eventual consistency may allow
 * a small overshoot under extreme concurrency — acceptable for booking
 * endpoints where the real protection is D1 transactional availability check.
 *
 * For stricter limits use Durable Objects, but KV is fine for this use case.
 */

export interface RateLimitResult {
  allowed: boolean
  /** Current count in the window */
  count: number
  /** Max allowed */
  limit: number
  /** Seconds until the window resets */
  resetInSec: number
}

export async function checkRateLimit(
  kv: KVNamespace,
  scope: string,
  identifier: string,
  limit: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000)
  const windowKey = Math.floor(now / windowSec)
  const key = `rl:${scope}:${identifier}:${windowKey}`
  const resetInSec = (windowKey + 1) * windowSec - now

  // KV get + conditional set
  const raw = await kv.get(key)
  const count = raw ? parseInt(raw, 10) : 0

  if (count >= limit) {
    return { allowed: false, count, limit, resetInSec }
  }

  // Increment and store with TTL
  const newCount = count + 1
  await kv.put(key, String(newCount), {
    expirationTtl: windowSec + 10, // small buffer beyond window
  })

  return { allowed: true, count: newCount, limit, resetInSec }
}

/**
 * Extract client IP from Cloudflare headers.
 * CF-Connecting-IP is set by Cloudflare and is the real client IP.
 */
export function getClientIp(event: H3Event): string {
  const req = event.node?.req
  const headers = req?.headers as Record<string, string | string[] | undefined> | undefined
  const cfIp = headers?.['cf-connecting-ip']
  if (typeof cfIp === 'string') return cfIp
  const xff = headers?.['x-forwarded-for']
  if (typeof xff === 'string') return xff.split(',')[0]!.trim()
  return req?.socket?.remoteAddress || 'unknown'
}

/**
 * Convenience: apply rate limit to an event. Returns true if allowed,
 * false if rate-limited (and sets a 429 response with headers).
 */
export async function enforceRateLimit(
  event: H3Event,
  kv: KVNamespace,
  scope: string,
  limit: number,
  windowSec: number,
): Promise<boolean> {
  const ip = getClientIp(event)
  const result = await checkRateLimit(kv, scope, ip, limit, windowSec)

  // Set rate-limit headers (RFC draft)
  setResponseHeaders(event, {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(Math.max(0, result.limit - result.count)),
    'X-RateLimit-Reset': String(result.resetInSec),
  })

  if (!result.allowed) {
    setResponseStatus(event, 429)
    setResponseHeader(event, 'Retry-After', String(result.resetInSec))
    setResponseHeader(event, 'Content-Type', 'application/json')
    return false
  }

  return true
}
