/**
 * Client middleware — protect /admin/** pages.
 * Redirects to /admin/login if not authenticated.
 * Skip for /admin/login itself.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/admin/login') return

  if (!to.path.startsWith('/admin')) return

  // Check session via API
  const { data } = await useFetch('/api/admin/session', { key: 'admin-session' })
  if (!data.value?.data) {
    return navigateTo('/admin/login')
  }
})
