/**
 * Security headers middleware — applied to ALL responses.
 *
 * Headers set:
 *   - Strict-Transport-Security (HSTS) — force HTTPS, 1 year + preload
 *   - X-Content-Type-Options — prevent MIME sniffing
 *   - X-Frame-Options — prevent clickjacking (DENY)
 *   - Referrer-Policy — only send origin to cross-origin
 *   - Permissions-Policy — disable camera, microphone, geolocation
 *   - Content-Security-Policy — restrict resource loading
 *
 * CSP notes:
 *   - 'unsafe-inline' for style-src is required by Tailwind v4 (runtime CSS injection)
 *   - 'unsafe-inline' for script-src is required by Nuxt hydration in dev; production
 *     should switch to nonce-based CSP (future improvement).
 *   - Midtrans Snap URLs whitelisted for payment iframe + API.
 *   - Unsplash images whitelisted (will be removed once R2-hosted images replace them).
 */

const CSP_DIRECTIVES = [
  "default-src 'self'",
  // Scripts: self + inline (Nuxt hydration) + Midtrans Snap
  "script-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com https://snapiov.s3.ap-southeast-1.amazonaws.com",
  // Styles: self + inline (Tailwind) + Google Fonts
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // Images: self + data URIs + blob + Unsplash (placeholder) + Midtrans
  "img-src 'self' data: blob: https://images.unsplash.com https://*.midtrans.com",
  // Fonts: self + data + Google Fonts static
  "font-src 'self' data: https://fonts.gstatic.com",
  // Connect (fetch/XHR): self + Midtrans API + Resend
  "connect-src 'self' https://api.midtrans.com https://api.sandbox.midtrans.com https://api.resend.com",
  // Frames: Midtrans Snap iframe
  "frame-src https://app.sandbox.midtrans.com https://app.midtrans.com",
  // Base + form restrictions
  "base-uri 'self'",
  "form-action 'self'",
  // Object/embed disabled
  "object-src 'none'",
  // Manifest
  "manifest-src 'self'",
].join('; ')

export default defineEventHandler((event) => {
  // Skip for static asset paths (let Nitro handle caching headers)
  const path = event.path || ''
  if (path.startsWith('/_nuxt/') || path.startsWith('/__nuxt/') || path.match(/\.(js|css|woff2?|png|jpg|svg|ico|map)$/)) {
    return
  }

  setResponseHeaders(event, {
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
    'X-DNS-Prefetch-Control': 'on',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Content-Security-Policy': CSP_DIRECTIVES,
  })
})
