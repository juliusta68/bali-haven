import { test, expect } from '@playwright/test'

/**
 * E2E test — full guest booking flow in mock mode (no Midtrans keys).
 *
 * Flow: home → /villas → villa detail → booking step 1 → step 2 → step 3 →
 * create booking (mock) → confirmation page.
 *
 * Prerequisites: local D1 seeded (pnpm db:seed), wrangler dev or pnpm dev running.
 */

test.describe('Booking flow — mock mode', () => {
  test('guest can browse villas and view villa detail', async ({ page }) => {
    // ---- 1. Home page ----
    await page.goto('/')
    await expect(page).toHaveTitle(/Bali Haven/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Pelarian tropis')

    // ---- 2. Navigate to /villas ----
    await page.getByRole('link', { name: /Villa/i }).first().click()
    await expect(page).toHaveURL(/\/villas/)
    await expect(page.getByTestId('bh-villacard').first()).toBeVisible({ timeout: 10000 })

    // ---- 3. Open a villa detail ----
    await page.getByTestId('bh-villacard').first().click()
    await expect(page).toHaveURL(/\/villas\/villa-/, { timeout: 10000 })
    await expect(page.getByTestId('bh-villagallery')).toBeVisible({ timeout: 10000 })
    await expect(page.getByTestId('bh-bookingcard')).toBeVisible({ timeout: 10000 })
  })

  test('booking flow step 1 renders with date inputs', async ({ page }) => {
    // Navigate directly to booking step 1 for a known villa
    await page.goto('/booking/villa-petitenget-seminyak')
    await expect(page.getByText('Tanggal & tamu')).toBeVisible({ timeout: 10000 })
    // Date inputs present
    await expect(page.locator('input[type="date"]').first()).toBeVisible()
    await expect(page.locator('input[type="date"]').nth(1)).toBeVisible()
  })

  test('anti double-booking prevents overlapping reservations', async ({ request }) => {
    // Create a booking via API, then try to create an overlapping one
    // 1. Get a villa ID
    const villasRes = await request.get('/api/villas/featured?locale=id&limit=1')
    const villasBody = await villasRes.json()
    const villaId = villasBody.data.items[0].id

    // Use dates far in the future to avoid conflicts with seed data
    // Villa Uluwatu Cliff has minNights=3, so use 5 nights
    const checkIn = '2027-03-10'
    const checkOut = '2027-03-15'

    // 2. Create first booking
    const create1 = await request.post('/api/bookings', {
      data: {
        villaId,
        checkIn,
        checkOut,
        adults: 2,
        children: 0,
        infants: 0,
        guest: {
          name: 'Test Guest 1',
          email: 'test1@example.com',
          phone: '+628123456789',
          locale: 'id',
        },
      },
    })
    expect(create1.ok()).toBeTruthy()
    const body1 = await create1.json()
    expect(body1.ok).toBe(true)

    // 3. Try overlapping booking — should fail with not_available
    // Use 3 nights (meets minNights=3) but overlaps with the first booking
    const create2 = await request.post('/api/bookings', {
      data: {
        villaId,
        checkIn: '2027-03-12', // overlaps with 03-10 to 03-15
        checkOut: '2027-03-15', // 3 nights, meets minNights
        adults: 2,
        children: 0,
        infants: 0,
        guest: {
          name: 'Test Guest 2',
          email: 'test2@example.com',
          phone: '+628123456789',
          locale: 'id',
        },
      },
    })
    const body2 = await create2.json()
    expect(body2.ok).toBe(false)
    // Should be blocked by availability check
    expect(body2.error?.code).toBe('not_available')
  })

  test('pricing calculation is correct for peak season', async ({ request }) => {
    // Villa Uluwatu Cliff: basePrice 12.5M, peak season ×1.4 = 17.5M/night
    // 5 nights Dec 22-27, 6 adults (baseGuestsIncluded=8, so no extra fee)
    // Expected: subtotal 87.5M + cleaning 750K + service 650K + tax (87.5M+650K)×10% = 8.815M
    // Total = 87.5M + 750K + 650K + 8.815M = 97.715M

    const villasRes = await request.get('/api/villas/featured?locale=id&limit=4')
    const villasBody = await villasRes.json()
    const villa = villasBody.data.items.find((v: any) => v.slug === 'villa-uluwatu-cliff')
    expect(villa).toBeDefined()

    const pricingRes = await request.get(`/api/pricing/${villa.id}`, {
      params: {
        checkIn: '2026-12-22',
        checkOut: '2026-12-27',
        adults: 6,
        children: 0,
        infants: 0,
      },
    })
    const pricingBody = await pricingRes.json()
    expect(pricingBody.ok).toBe(true)

    const p = pricingBody.data
    expect(p.nights).toBe(5)
    expect(p.subtotalIdr).toBe(87_500_000) // 17.5M × 5
    expect(p.extraGuestFeeIdr).toBe(0) // 6 ≤ baseGuestsIncluded=8
    expect(p.cleaningFeeIdr).toBe(750_000)
    expect(p.serviceFeeIdr).toBe(650_000)
    expect(p.taxIdr).toBe(8_815_000) // (87.5M + 650K) × 10%
    expect(p.totalIdr).toBe(97_715_000)
    expect(p.minNightsMet).toBe(true)
  })

  test('admin login flow works', async ({ request }) => {
    // Login with seeded admin credentials
    const loginRes = await request.post('/api/admin/login', {
      data: {
        email: 'admin@bali-haven.id',
        password: 'Admin12345',
      },
    })
    const loginBody = await loginRes.json()
    expect(loginBody.ok).toBe(true)
    expect(loginBody.data.user.role).toBe('admin')

    // Wrong password should fail
    const wrongRes = await request.post('/api/admin/login', {
      data: {
        email: 'admin@bali-haven.id',
        password: 'wrongpassword',
      },
    })
    const wrongBody = await wrongRes.json()
    expect(wrongBody.ok).toBe(false)
    expect(wrongBody.error.code).toBe('invalid_credentials')
  })

  test('i18n switches between ID and EN', async ({ page }) => {
    // Default (ID)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Pelarian tropis')

    // Switch to EN
    await page.goto('/en/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('A private tropical escape')
  })

  test('villa detail page has schema.org JSON-LD', async ({ page }) => {
    await page.goto('/villas/villa-petitenget-seminyak')
    await page.waitForLoadState('networkidle')
    // @nuxtjs/seo adds breadcrumb schema too — expect at least 1 script
    const scriptCount = await page.locator('script[type="application/ld+json"]').count()
    expect(scriptCount).toBeGreaterThanOrEqual(1)

    // Find the VacationRental schema specifically
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
    const rentalSchema = scripts.find((s) => s.includes('VacationRental'))
    expect(rentalSchema).toBeDefined()
    expect(rentalSchema).toContain('Villa Petitenget')
  })

  test('security headers are present', async ({ request }) => {
    const res = await request.get('/')
    const headers = res.headers()

    expect(headers['strict-transport-security']).toContain('max-age=31536000')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['content-security-policy']).toContain('default-src')
    expect(headers['content-security-policy']).toContain('frame-src')
  })

  test('skip-to-content link is present', async ({ page }) => {
    await page.goto('/')
    const skipLink = page.getByRole('link', { name: /Lewati ke konten utama|Skip to main content/i })
    await expect(skipLink).toBeAttached()
  })
})
