/** GET /api/admin/session — returns the current admin session (or null). */
export default defineEventHandler(async (event) => {
  const session = await getUserSession(event)
  if (!session?.user || session.user.role !== 'admin') {
    return { ok: true, data: null }
  }
  return {
    ok: true,
    data: {
      user: session.user,
      expiresAt: (session as any).expiresAt,
    },
  }
})
