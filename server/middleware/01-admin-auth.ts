/**
 * Server middleware — protect all /api/admin/** routes except login.
 * Requires a valid admin session for everything except /api/admin/login
 * (which does its own auth + rate limiting).
 */
export default defineEventHandler(async (event) => {
  const path = event.path || ''
  if (!path.startsWith('/api/admin')) return

  // Login endpoint does its own auth — skip
  if (path === '/api/admin/login') return

  // Session check endpoint — read-only, no requireAdmin
  if (path === '/api/admin/session') return

  // All other /api/admin/** require admin session
  const session = await getUserSession(event)
  if (!session?.user || session.user.role !== 'admin') {
    setResponseStatus(event, 401)
    setResponseHeader(event, 'Content-Type', 'application/json')
    return {
      ok: false,
      error: { code: 'unauthorized', message: 'Admin login required' },
    }
  }
})
