# Bali Haven

> Premium villa booking platform untuk Bali. Dibangun dengan Nuxt 4, Cloudflare Workers, D1, R2, KV.  
> Tropical luxury, editorial, premium. i18n ID/EN. TypeScript strict.

**Stack:** Nuxt 4 · Cloudflare Workers (D1 + R2 + KV + Cron) · Tailwind v4 + Nuxt UI v3 · Drizzle ORM · Zod · nuxt-auth-utils · Midtrans Snap · Resend · Playwright · Vitest

---

## Daftar isi

1. [Setup lokal](#setup-lokal)
2. [Cloudflare resources](#cloudflare-resources)
3. [Secrets](#secrets)
4. [Migrasi database](#migrasi-database)
5. [Deploy ke staging & production](#deploy)
6. [Fitur yang sudah diimplementasi](#fitur)
7. [Fitur yang belum diimplementasi](#todo)
8. [Testing](#testing)
9. [Audit & security](#audit)

---

## Setup lokal

### Prasyarat

- Node.js ≥ 20
- pnpm (via `corepack enable && corepack prepare pnpm@latest --activate`)
- Wrangler (`pnpm add -g wrangler` atau via `npx`)

### Langkah

```bash
# 1. Clone & install
git clone <repo-url> bali-haven
cd bali-haven
pnpm install

# 2. Copy env example
cp .dev.vars.example .dev.vars
# Edit .dev.vars dengan Midtrans sandbox keys + Resend API key

# 3. Apply D1 migration ke local mirror
pnpm db:migrate:local

# 4. Seed data (6 areas, 20 amenities, 8 villas Bali realistis)
pnpm db:seed

# 5. Buat admin user pertama
pnpm create-admin --email=admin@bali-haven.id --name="Admin" --password=YourPass123

# 6. Jalankan dev server
pnpm dev          # Nuxt dev (HMR, port 3000) — tanpa D1 bindings
# atau
pnpm build && pnpm preview   # wrangler dev (port 8787) — dengan D1/R2/KV bindings asli
```

Buka:
- `http://localhost:3000` (dev mode, tanpa bindings)
- `http://localhost:8787` (preview mode, dengan bindings — **recommended untuk testing API**)
- `http://localhost:8787/admin/login` (admin console)

---

## Cloudflare resources

Buat resource sekali untuk production dan staging:

```bash
# Login
pnpm wrangler login

# D1 database
pnpm wrangler d1 create bali-haven-db              # production
pnpm wrangler d1 create bali-haven-db-staging      # staging

# R2 bucket (image storage)
pnpm wrangler r2 bucket create bali-haven-media
pnpm wrangler r2 bucket create bali-haven-media-staging

# KV namespace (cache, rate limit, idempotency)
pnpm wrangler kv namespace create KV                          # → id
pnpm wrangler kv namespace create KV --env staging            # → staging id
pnpm wrangler kv namespace create KV --env production         # → prod id
```

Setelah dapat IDs, update `wrangler.jsonc`:
- `database_id` di `d1_databases`
- `id` di `kv_namespaces`
- Pastikan bucket names sudah benar di `r2_buckets`

---

## Secrets

Secrets tidak boleh hardcode. Set via `wrangler secret put`:

```bash
# Production secrets
pnpm wrangler secret put NUXT_SESSION_PASSWORD --env production
pnpm wrangler secret put MIDTRANS_SERVER_KEY --env production
pnpm wrangler secret put MIDTRANS_CLIENT_KEY --env production
pnpm wrangler secret put RESEND_API_KEY --env production
pnpm wrangler secret put BOOKING_FROM_EMAIL --env production

# Staging secrets (sandbox keys)
pnpm wrangler secret put NUXT_SESSION_PASSWORD --env staging
pnpm wrangler secret put MIDTRANS_SERVER_KEY --env staging
pnpm wrangler secret put MIDTRANS_CLIENT_KEY --env staging
pnpm wrangler secret put RESEND_API_KEY --env staging
pnpm wrangler secret put BOOKING_FROM_EMAIL --env staging
```

Untuk dev lokal, edit `.dev.vars` (gitignored):

```
NUXT_SESSION_PASSWORD=generate_with_openssl_rand_base64_32
MIDTRANS_SERVER_KEY=SB-Mid_server_your_sandbox_key
MIDTRANS_CLIENT_KEY=SB-Mid_client_your_sandbox_key
RESEND_API_KEY=re_your_key
BOOKING_FROM_EMAIL=Bali Haven <bookings@your-domain.com>
PUBLIC_SITE_URL=http://localhost:8787
```

Generate session password:
```bash
openssl rand -base64 32
```

---

## Migrasi database

```bash
# Generate migration dari schema Drizzle
pnpm db:generate

# Apply ke local D1 mirror (.wrangler/state/v3/d1/)
pnpm db:migrate:local

# Apply ke remote D1 (staging)
pnpm db:migrate:remote --env staging

# Apply ke remote D1 (production)
pnpm db:migrate:remote --env production

# Seed data
pnpm db:seed                      # local
# Untuk remote seed, jalankan script dengan remote D1 binding

# Drizzle Studio (GUI browser)
pnpm db:studio
```

---

## Deploy

### Deploy ke staging

```bash
# 1. Pastikan secrets sudah diset
pnpm wrangler secret list --env staging

# 2. Apply migration ke staging D1
pnpm db:migrate:remote --env staging

# 3. Build & deploy
pnpm build
pnpm wrangler deploy --env staging

# Output: https://bali-haven-staging.<your-subdomain>.workers.dev
```

### Deploy ke production

```bash
# 1. Pastikan secrets sudah diset
pnpm wrangler secret list --env production

# 2. Apply migration ke production D1
pnpm db:migrate:remote --env production

# 3. Build & deploy
pnpm build
pnpm wrangler deploy --env production

# Output: https://bali-haven-prod.<your-subdomain>.workers.dev
# Atau custom domain: https://bali-haven.id
```

### Custom domain

Set di `wrangler.jsonc`:
```jsonc
"env": {
  "production": {
    "routes": [
      { "pattern": "bali-haven.id/*", "custom_domain": true }
    ]
  }
}
```

Lalu deploy — Cloudflare akan provision SSL certificate otomatis.

---

## Fitur

### ✅ Sudah diimplementasi (Phase 1–7)

**Phase 1 — Inisialisasi**
- Nuxt 4 + Cloudflare Workers (`cloudflare_module` preset)
- Nitro + wrangler.jsonc (D1, R2, KV, Cron Triggers, nodejs_compat)
- Modul: Nuxt UI v3, Tailwind v4, @nuxt/image, @nuxtjs/i18n v10, @nuxtjs/seo, nuxt-auth-utils, VueUse, Zod, Drizzle
- ESLint + Prettier, TypeScript strict, pnpm
- i18n ID/EN dengan prefix_except_default strategy
- Self-hosted fonts (Cormorant Garamond + Inter) via @nuxt/fonts

**Phase 2 — Database**
- 12 tabel Drizzle: villas, villa_translations, villa_images, areas, amenities, villa_amenities, seasonal_rates, availability_blocks, bookings, payments, guests, admin_users
- ULID untuk villas/bookings (sortable), nanoid untuk lainnya
- Integer IDR untuk semua money, timestamp UTC ms
- Indexes untuk listing & availability queries
- Seed 8 villa Bali realistis (Canggu, Seminyak, Ubud, Uluwatu, Nusa Dua, Sanur)
- Query utilities: listVillas (filtered), getVillaBySlug, checkAvailability, getVillaPricing, getAvailabilityCalendar, getAreasWithCounts, getFeaturedVillas, getAllAmenities
- API endpoints: /api/villas, /api/villas/[slug], /api/availability/[id], /api/pricing/[id], /api/availability/calendar/[id], /api/areas, /api/amenities, /api/testimonials, /api/villas/featured

**Phase 3 — Design system**
- Design tokens: ivory/sand/jungle/charcoal/gold palette, WCAG AA verified (15:1 charcoal-on-ivory)
- Typography scale: display 72px → eyebrow 12px
- Nuxt UI v3 customization: Button, Input, Select, Modal, Card, Badge (all ≥44px tap target)
- 12 komponen: BhNavbar (glass sticky), BhFooter, BhSearchBar, BhVillaCard, BhSectionHeading, BhSkeleton, BhEmptyState, BhErrorState, BhColorModeToggle, ULocaleSwitcher, PaletteCard, TypeRow
- Page transitions dengan prefers-reduced-motion respect
- Dark mode elegant (warm-black + gold)
- Halaman `/design` showcase

**Phase 4 — Halaman tamu**
- Home: hero full-bleed + SearchBar, featured villas, area exploration, testimonials, CTA strip
- `/villas`: filter (area, harga, kamar, fasilitas, tanggal), sort, pagination, **URL sync** via useVillasListing composable
- `/villas/[slug]`: galeri + lightbox (swipe mobile, keyboard nav), quick facts, deskripsi i18n, fasilitas grid, kalender ketersediaan + harga per hari, seasonal rates table, lokasi (SVG map), aturan rumah, sticky booking card (desktop) / bottom sheet (mobile)
- SEO: meta + OG, schema.org `VacationRental` JSON-LD, dynamic sitemap (`/api/__sitemap__/urls`), hreflang, robots.txt
- routeRules SWR: `/` 1h, `/villas/**` 1h, `/api/areas` 1h, `/api/availability/calendar/**` 5m
- @nuxt/image: AVIF/WebP, responsive densities

**Phase 5 — Booking flow**
- Pricing module (`shared/pricing.ts`): per-night (seasonal), extra guest fee, cleaning, service, tax 10% (PPN), total — **38 unit tests** (Vitest)
- Anti double-booking: D1 atomic check + insert booking + availability_block
- Pending hold 15 menit, auto-release via Cron `*/5 * * * *`
- 3-step booking: tanggal & tamu → data tamu → ringkasan & bayar → konfirmasi
- Midtrans Snap integration via `PaymentProvider` interface (sandbox + production)
- Webhook idempotent + SHA512 signature verification + status API defense-in-depth
- Email konfirmasi via Resend (HTML template ID/EN)
- Magic link booking view (`/booking/[token]`, 7-day TTL)
- KV rate limit: 5 bookings per minute per IP
- Composable: useBookingFlow (sessionStorage multi-step), useAvailabilityCalendar

**Phase 6 — Admin console**
- Protected `/admin` dengan nuxt-auth-utils (session cookie, 24h TTL)
- Server middleware protect `/api/admin/**`, client middleware protect `/admin/**`
- Rate limit login: 5 attempts per minute per IP
- Dashboard: villaCount, bookingsThisMonth, revenueThisMonth, occupancy%, today check-in/out, recent bookings
- Villa CRUD: list, new, edit (4 tabs: Content ID/EN, Photos, Amenities, Pricing)
- R2 image upload: JPEG/PNG/WebP/AVIF, max 5MB, max 10 files, reorder, set cover, delete (D1+R2)
- Calendar management: seasonal rates CRUD, availability blocks CRUD, calendar preview
- Booking management: list with status filter, detail, status change (pending→confirmed→completed)
- Create admin script: `pnpm create-admin`

**Phase 7 — Finalisasi**
- Security headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- Zod validation audit: semua POST/PUT/GET endpoints tervalidasi
- Workers runtime compatibility verified (Web APIs only in server code)
- Accessibility: skip-to-content link, ARIA labels, focus-visible, keyboard nav, tap target ≥44px, prefers-reduced-motion
- Playwright e2e tests: booking flow, anti double-booking, pricing calculation, admin login, i18n, schema.org, security headers
- Vitest unit tests: 38 pricing edge cases

---

## TODO

### Belum diimplementasi

- [ ] **R2 media proxy** — `/api/media/[key]` untuk serve R2 images dengan caching headers (saat ini URL langsung ke R2 atau Unsplash placeholder)
- [ ] **Image optimization pipeline** — auto-resize + AVIF/WebP conversion on upload (saat ini raw upload)
- [ ] **WebAuthn login** — nuxt-auth-utils mendukung WebAuthn/passkey, belum di-wire untuk admin
- [ ] **OAuth login** — Google/GitHub untuk admin (config keys sudah di .dev.vars.example)
- [ ] **Real map integration** — Google Maps / MapLibre untuk villa location (saat ini SVG placeholder)
- [ ] **Reviews/ratings** — tabel `reviews` belum dibuat, testimoni saat ini static
- [ ] **Search by date range di home SearchBar** — saat ini redirect ke /villas dengan query params, belum ada live availability check di home
- [ ] **Multi-currency display** — saat ini IDR only (sesuai requirement), bisa ditambah USD/EUR display dengan conversion
- [ ] **WhatsApp notification** — template WhatsApp Business API untuk booking confirmation
- [ ] **Owner dashboard** — villa owners bisa login dan lihat booking mereka sendiri
- [ ] **Promo/discount codes** — tabel `promo_codes` + apply di booking flow
- [ ] **Deposit payment** — partial payment (50%) option, bukan full upfront
- [ ] **Automated testing CI** — GitHub Actions untuk run vitest + e2e + typecheck
- [ ] **Nonce-based CSP** — production CSP saat ini pakai 'unsafe-inline' untuk script, seharusnya nonce-based
- [ ] **OG image generation** — @nuxtjs/og-image di-disabled (Phase 1), bisa di-enable dengan R2-backed image pipeline
- [ ] **Analytics** — Plausible/PostHog integration (config keys sudah di .dev.vars.example)
- [ ] **Sitemap for /villas pagination** — saat ini hanya villa detail pages, bisa tambah paginated listing URLs
- [ ] **Admin amenities management** — UI untuk CRUD amenities (saat ini via seed/DB)
- [ ] **Admin villa amenities save** — toggle amenities di admin edit villa (UI ada, endpoint belum)
- [ ] **Booking export** — CSV/Excel export untuk admin
- [ ] **Email templates** — lebih banyak templates (pending reminder, check-in reminder, cancellation)
- [ ] **Refund flow** — trigger refund via Midtrans API dari admin
- [ ] **iCal export** — calendar feed untuk villa owners
- [ ] **Channel manager integration** — sync dengan Airbnb/Booking.com availability

---

## Testing

### Unit tests (Vitest)

```bash
pnpm test          # 38 pricing edge cases
pnpm test:watch    # watch mode
pnpm test:coverage # with coverage report
```

Coverage:
- Date helpers (nightsBetween, addDays, cross-month)
- Base pricing (1-31 nights, min/max enforcement)
- Seasonal rates (low/high/peak, cross-season, exclusive end_date, per-rate min nights)
- Extra guest fee (adults, children, infants free, scales with nights)
- Tax calculation (10% PPN, rounded, 0%, 11%, taxable base)
- Total integrity (sum of components)
- Validation errors (same-day, 0 guests, multiple errors)
- Reference generator uniqueness

### E2E tests (Playwright)

```bash
pnpm test:e2e      # run all e2e tests (auto-starts wrangler dev)
pnpm test:e2e:ui   # interactive UI mode
```

Tests:
- Guest browse villas + view detail
- Booking flow step 1 renders
- Anti double-booking (overlapping dates blocked)
- Pricing calculation (peak season 5 nights = IDR 97,715,000)
- Admin login (correct + wrong password)
- i18n ID/EN switch
- Schema.org JSON-LD on villa detail
- Security headers present
- Skip-to-content link present

Prerequisites: D1 seeded + admin user created.

### Typecheck

```bash
pnpm typecheck     # vue-tsc strict mode
```

---

## Audit

### Security headers

Semua response headers set via `server/middleware/00-security-headers.ts`:

| Header | Value |
|---|---|
| Strict-Transport-Security | `max-age=31536000; includeSubDomains; preload` |
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `DENY` |
| Referrer-Policy | `strict-origin-when-cross-origin` |
| Permissions-Policy | `camera=(), microphone=(), geolocation=(self), interest-cohort=()` |
| Content-Security-Policy | Full CSP dengan Midtrans + Google Fonts + Unsplash whitelisted |

CSP directives:
```
default-src 'self'
script-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com
img-src 'self' data: blob: https://images.unsplash.com https://*.midtrans.com
font-src 'self' data: https://fonts.gstatic.com
connect-src 'self' https://api.midtrans.com https://api.sandbox.midtrans.com https://api.resend.com
frame-src https://app.sandbox.midtrans.com https://app.midtrans.com
base-uri 'self'
form-action 'self'
object-src 'none'
```

> **Note:** Production CSP menggunakan `'unsafe-inline'` untuk script (Nuxt hydration). Untuk strict CSP, implementasi nonce-based di masa depan.

### Zod validation audit

Semua endpoint yang menerima input tervalidasi dengan Zod:

| Endpoint | Schema |
|---|---|
| POST /api/bookings | BodySchema (villaId, dates, guests, guest data) |
| POST /api/admin/login | BodySchema (email, password) |
| POST /api/admin/villas | BodySchema (slug, area, capacity, pricing) |
| PUT /api/admin/villas/[id] | BodySchema (partial villa + translations) |
| POST /api/admin/villas/[id]/rates | BodySchema (name, dates, price) |
| POST /api/admin/villas/[id]/blocks | BodySchema (dates, reason, note) |
| PUT /api/admin/images/[id] | BodySchema (alt, position, isCover) |
| PUT /api/admin/bookings/[id] | BodySchema (status) |
| POST /api/webhooks/midtrans | WebhookSchema (order_id, status, signature) |
| GET /api/villas | QuerySchema (locale, filters, sort, pagination) |
| GET /api/villas/[slug] | QuerySchema (locale) |
| GET /api/pricing/[id] | QuerySchema (dates, guests) |
| GET /api/availability/[id] | QuerySchema (checkIn, checkOut) |
| GET /api/availability/calendar/[id] | QuerySchema (month YYYY-MM) |
| GET /api/admin/bookings | QuerySchema (status, pagination) |
| All locale queries | z.enum(['id', 'en']).default('id') |

### Workers runtime compatibility

✅ Semua server code menggunakan Web APIs:
- `fetch()` — HTTP requests (Midtrans, Resend)
- `crypto.subtle.digest()` — SHA-512 untuk Midtrans signature
- `btoa()` — Base64 encoding untuk Basic Auth
- `TextEncoder` — string to bytes
- `Date.now()` — timestamps
- `URL` — URL parsing

❌ Tidak ada Node.js API di server runtime:
- `fs`, `path`, `process`, `Buffer`, `__dirname` — **only** in `server/database/seed.ts` (runs locally via tsx, not in Workers)
- `better-sqlite3` — only in seed script (local D1 file access)
- `bcryptjs` — pure JS, Workers-safe ✅

### Performance

- **routeRules SWR**: listing & detail pages cached 1h, calendar 5m
- **@nuxt/image**: AVIF/WebP, responsive densities (1x, 2x), lazy loading
- **Font preloading**: @nuxt/fonts self-hosts + preloads Cormorant + Inter
- **Code splitting**: Nuxt automatic route-based splitting
- **Prerender**: home page + i18n message JSON prerendered at build time
- **D1 indexes**: 30+ indexes tuned for listing filters & availability overlap queries

### Accessibility (WCAG AA target)

- ✅ **Color contrast**: charcoal-on-ivory 15:1 (AAA), jungle-on-ivory 11:1 (AAA), gold-on-charcoal 8.5:1 (AAA)
- ✅ **Tap targets**: all interactive elements ≥ 44×44px (`min-h-11` in CSS + Nuxt UI config)
- ✅ **Keyboard navigation**: skip-to-content link, focus-visible outlines (gold), logical tab order
- ✅ **ARIA labels**: icon-only buttons have `aria-label`, nav has `aria-label`, modals have `role`
- ✅ **prefers-reduced-motion**: all transitions disabled, only opacity fade
- ✅ **Semantic HTML**: `<nav>`, `<main>`, `<article>`, `<header>`, `<footer>`, `<section>`
- ✅ **Form labels**: all inputs have associated `<label>` via UFormField
- ✅ **Error states**: BhErrorState + BhEmptyState with proper ARIA roles

---

## Project structure

```
bali-haven/
├── app/                          # Nuxt 4 app layer (srcDir)
│   ├── app.vue                   # Root: UApp → NuxtLayout → NuxtPage
│   ├── error.vue                 # Error boundary
│   ├── assets/css/main.css       # Design tokens + Tailwind v4 + Nuxt UI
│   ├── components/               # 20+ components (Bh*, Admin*, etc.)
│   ├── composables/              # useVillasListing, useBookingFlow, useAvailabilityCalendar
│   ├── layouts/                  # default.vue + admin.vue
│   ├── middleware/admin.ts       # protect /admin/**
│   └── pages/                    # home, /villas, /booking, /admin, /design, placeholders
├── i18n/locales/                 # id.json + en.json
├── server/
│   ├── api/                      # public + admin + webhooks endpoints
│   ├── database/                 # schema, migrations, client, queries, seed
│   ├── middleware/               # 00-security-headers, 01-admin-auth
│   ├── payments/                 # provider interface + Midtrans impl
│   ├── services/                 # email (Resend)
│   ├── tasks/                    # cron handlers (release-pending, reminders)
│   └── utils/                    # auth, rateLimit
├── shared/                       # #shared alias (auto-imported)
│   ├── pricing.ts                # pure pricing module
│   ├── types/index.ts            # CloudflareBindings, etc.
│   ├── utils/index.ts            # formatIDR, toBaliTime, etc.
│   └── zod/index.ts              # shared Zod schemas
├── test/
│   ├── pricing.test.ts           # 38 Vitest unit tests
│   └── e2e/booking-flow.spec.ts  # Playwright e2e tests
├── scripts/create-admin.ts       # CLI: create first admin
├── docs/                         # database.md, booking.md, admin.md
├── nuxt.config.ts                # modules, nitro, i18n, image, seo, routeRules
├── wrangler.jsonc                # D1/R2/KV bindings, cron, envs
├── drizzle.config.ts             # Drizzle Kit config
├── vitest.config.ts              # Vitest config
├── playwright.config.ts          # Playwright config
└── package.json                  # scripts: dev, build, preview, deploy, test, db:*, create-admin
```

---

## License

Proprietary — Bali Haven.
