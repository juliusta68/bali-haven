/**
 * GET /api/__sitemap__/urls
 * Dynamic sitemap source — returns all published villa slugs.
 * @nuxtjs/sitemap fetches this and merges into /sitemap.xml.
 */
import { useDb } from '#server/database/client'
import { listVillas } from '#server/database/queries'

export default defineSitemapEventHandler(async (event) => {
  const db = useDb(event)
  // Fetch all published villas (English names, large page size to get all)
  const result = await listVillas(db, { locale: 'en', page: 1, pageSize: 50 })

  return result.items.map((v) => ({
    loc: `/villas/${v.slug}`,
    changefreq: 'weekly',
    priority: 0.8,
    lastmod: new Date().toISOString(),
    // hreflang alternates
    alternatives: [
      { hreflang: 'id', href: `/villas/${v.slug}` },
      { hreflang: 'en', href: `/en/villas/${v.slug}` },
    ],
  }))
})
