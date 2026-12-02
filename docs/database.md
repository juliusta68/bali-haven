# Bali Haven — Database (D1 / Drizzle)

> Phase 2 deliverable: schema, migration, seed, query utilities.
> Folder: `server/database/`

---

## ERD (Entity-Relationship Diagram)

```mermaid
erDiagram
  areas ||--o{ villas : "area_id"
  villas ||--o{ villa_translations : "villa_id"
  villas ||--o{ villa_images : "villa_id"
  villas ||--o{ villa_amenities : "villa_id"
  amenities ||--o{ villa_amenities : "amenity_id"
  villas ||--o{ seasonal_rates : "villa_id"
  villas ||--o{ availability_blocks : "villa_id"
  villas ||--o{ bookings : "villa_id"
  guests ||--o{ bookings : "guest_id"
  bookings ||--o{ payments : "booking_id"
  bookings ||--o{ availability_blocks : "booking_id (nullable)"

  areas {
    text id PK
    text slug UK
    text name_id
    text name_en
    text region
    real latitude
    real longitude
    integer created_at
    integer updated_at
  }

  amenities {
    text id PK
    text slug UK
    text name_id
    text name_en
    text icon
    text category
    integer created_at
  }

  villas {
    text id PK "ULID — sortable"
    text slug UK
    text area_id FK
    real latitude
    real longitude
    text address
    integer bedrooms
    integer bathrooms
    integer max_guests
    integer size_sqm
    integer base_price_idr "integer IDR"
    text currency "default IDR"
    integer cleaning_fee_idr
    integer service_fee_idr
    integer min_nights
    integer max_nights
    integer published
    integer featured
    integer created_at
    integer updated_at
    integer deleted_at "soft delete"
  }

  villa_translations {
    text id PK
    text villa_id FK
    text locale "id | en"
    text name
    text summary
    text description
    integer created_at
  }

  villa_images {
    text id PK
    text villa_id FK
    text r2_key
    text url
    text alt_id
    text alt_en
    text source "unsplash | r2 | upload"
    text unsplash_id
    text unsplash_url
    text photographer_name
    text photographer_url
    integer width
    integer height
    integer position
    integer is_cover
    integer created_at
  }

  villa_amenities {
    text villa_id PK,FK
    text amenity_id PK,FK
    text note_id
    text note_en
  }

  seasonal_rates {
    text id PK
    text villa_id FK
    text name
    text start_date "YYYY-MM-DD"
    text end_date
    integer price_idr
    text currency
    integer min_nights
    integer created_at
  }

  availability_blocks {
    text id PK
    text villa_id FK
    text start_date "YYYY-MM-DD"
    text end_date
    text reason "booking|maintenance|owner|holiday"
    text booking_id FK "nullable"
    text note
    integer created_at
  }

  guests {
    text id PK
    text email UK
    text phone
    text name
    text locale
    text country
    integer created_at
    integer updated_at
    integer deleted_at
  }

  bookings {
    text id PK "ULID"
    text reference UK "BH-2026-00001"
    text villa_id FK
    text guest_id FK
    text check_in "YYYY-MM-DD"
    text check_out
    integer nights
    integer adults
    integer children
    integer infants
    integer price_per_night_idr
    integer subtotal_idr
    integer cleaning_fee_idr
    integer service_fee_idr
    integer total_idr
    text currency
    text status "pending|confirmed|completed|cancelled"
    text payment_status "pending|paid|partial|refunded|failed"
    text notes
    integer created_at
    integer updated_at
    integer confirmed_at
    integer cancelled_at
  }

  payments {
    text id PK
    text booking_id FK
    text provider "midtrans|xendit|manual"
    text provider_transaction_id
    integer amount_idr
    text currency
    text status "pending|paid|failed|refunded"
    text method
    integer paid_at
    text metadata "JSON"
    integer created_at
  }

  admin_users {
    text id PK
    text email UK
    text name
    text role "admin|manager|staff"
    text password_hash
    integer active
    integer last_login_at
    integer created_at
    integer updated_at
    integer deleted_at
  }
```

---

## Konvensi schema

| Aspek | Konvensi |
|---|---|
| **ID `villas` & `bookings`** | ULID (26 char, sortable, time-ordered) — `import { ulid } from 'ulid'` |
| **ID lain** | nanoid(10) atau nanoid(12) — `import { nanoid } from 'nanoid'` |
| **Timestamps** | Integer Unix epoch (ms) UTC, `mode: 'timestamp'` Drizzle → JS Date. Default: `(unixepoch() * 1000)` |
| **Money** | Integer IDR (no decimals). Setiap kolom `*_idr` punya pasangan `currency` text default `'IDR'` |
| **Tanggal stay** | `text` YYYY-MM-DD dalam zona waktu Asia/Makassar (UTC+8, no DST) |
| **Soft delete** | `deleted_at INTEGER NULL` di `villas`, `guests`, `admin_users` |
| **i18n** | Tabel `villa_translations` (one row per villa × locale). Lookup `areas` & `amenities` pakai kolom `name_id` + `name_en` langsung |
| **FK deletion** | `villas → translations/images/amenities/rates/blocks`: cascade. `bookings → villa/guest`: restrict. `availability_blocks → bookings`: set null |

---

## Indexes (untuk performance)

### Listing query
- `villas (published, featured)` — featured-first listing
- `villas (area_id)` — filter by area
- `villas (base_price_idr)` — price range filter
- `villas (bedrooms)`, `villas (max_guests)` — capacity filter
- `villas (deleted_at)` — soft-delete exclusion
- `villa_translations (villa_id, locale)` UNIQUE — i18n lookup
- `villa_images (villa_id, position)` — gallery order
- `villa_images (villa_id, is_cover)` — cover lookup

### Availability query (paling kritikal)
- `availability_blocks (villa_id, start_date, end_date)` — range scan untuk konflik
- `bookings (villa_id, check_in, check_out)` — overlap query
- `seasonal_rates (villa_id, start_date, end_date)` — pricing lookup per malam

### Lookup lain
- `bookings (status)`, `bookings (payment_status)`, `bookings (reference)` UNIQUE
- `payments (booking_id)`, `payments (status)`, `payments (provider, provider_transaction_id)`
- `areas (region)`, `amenities (category)`
- `villa_amenities (amenity_id)` — reverse lookup
- `admin_users (role)`, `admin_users (active)`

---

## File structure

```
server/database/
├── schema/
│   └── index.ts          # 12 tabel + types + indexes
├── migrations/
│   ├── 0000_robust_azazel.sql   # CREATE TABLE + CREATE INDEX (46 statements)
│   └── meta/                    # drizzle-kit journal
├── client.ts             # createDb(d1) + useDb(event)
├── queries.ts            # listVillas, getVillaBySlug, checkAvailability, getVillaPricing
└── seed.ts               # 6 areas, 20 amenities, 8 villas (ID+EN), 37 images, 110 amenity links, 24 rates
```

---

## Cara menjalankan secara lokal

```bash
# 1. Generate SQL migration dari schema Drizzle
pnpm db:generate
#   → server/database/migrations/0000_*.sql

# 2. Apply ke local D1 mirror (.wrangler/state/v3/d1/<binding>.sqlite)
pnpm db:migrate:local
#   → 46 statements executed

# 3. Seed data (8 villa Bali realistis)
pnpm db:seed
#   → 6 areas, 20 amenities, 8 villas, 16 translations,
#     37 Unsplash images w/ credit, 110 amenity links, 24 seasonal rates

# 4. Apply ke remote D1 (production/staging — butuh wrangler login)
pnpm db:migrate:remote

# 5. Drizzle Studio (GUI browse data) — optional
pnpm db:studio
```

---

## Query utilities (`server/database/queries.ts`)

| Function | Signature | Tujuan |
|---|---|---|
| `listVillas(db, filters)` | `filters: { locale, areaSlug?, bedroomsMin?, guestsMin?, priceMinIdr?, priceMaxIdr?, availableFrom?, availableTo?, featuredOnly?, page?, pageSize? }` | Listing terfilter + paginasi. Filter availability otomatis exclude villa yang konflik. |
| `getVillaBySlug(db, slug, locale)` | `slug: string, locale: 'id' \| 'en'` | Detail villa + translations + images + amenities + seasonal rates |
| `checkAvailability(db, villaId, checkIn, checkOut)` | `checkIn/checkOut: YYYY-MM-DD` | Return `{ available: boolean, conflicts: AvailabilityBlock[] }`. Range overlap: `existing.start < requested.checkOut AND existing.end > requested.checkIn` |
| `getVillaPricing(db, villaId, checkIn, checkOut)` | Same as above | Per-night breakdown menerapkan seasonal rates, plus subtotal + cleaning + service = total |

### Contoh pemakaian di server route

```ts
import { useDb } from '#server/database/client'
import { listVillas, getVillaBySlug, checkAvailability, getVillaPricing } from '#server/database/queries'

export default defineEventHandler(async (event) => {
  const db = useDb(event)
  // Listing terfilter
  const result = await listVillas(db, { locale: 'id', areaSlug: 'canggu', bedroomsMin: 3 })
  // Detail
  const villa = await getVillaBySlug(db, 'villa-tegal-sari-canggu', 'id')
  // Availability
  const avail = await checkAvailability(db, villa.id, '2026-11-01', '2026-11-05')
  // Pricing
  const price = await getVillaPricing(db, villa.id, '2026-12-22', '2026-12-27')
})
```

---

## API endpoints (testing)

| Endpoint | Method | Params | Output |
|---|---|---|---|
| `/api/health` | GET | — | Bindings + DB row counts |
| `/api/villas` | GET | `locale, area, bedroomsMin, guestsMin, priceMinIdr, priceMaxIdr, availableFrom, availableTo, featuredOnly, page, pageSize` | `{ items, total, page, pageSize }` |
| `/api/villas/:slug` | GET | `locale` | Full villa detail |
| `/api/availability/:villaId` | GET | `checkIn, checkOut` (YYYY-MM-DD) | `{ available, conflicts }` |
| `/api/pricing/:villaId` | GET | `checkIn, checkOut` | `{ nights, perNight[], subtotalIdr, cleaningFeeIdr, serviceFeeIdr, totalIdr, minNightsMet }` |

---

## Seed data summary

| Tabel | Rows | Catatan |
|---|---|---|
| `areas` | 6 | Canggu, Seminyak, Ubud, Uluwatu, Nusa Dua, Sanur (region Badung/Gianyar/Denpasar) |
| `amenities` | 20 | Kategori: general, kitchen, outdoor, service |
| `villas` | 8 | ULID IDs, featured: 4, published: all true |
| `villa_translations` | 16 | 2 per villa (ID + EN) |
| `villa_images` | 37 | Unsplash, 1 cover per villa, dengan `photographer_name` + `photographer_url` |
| `villa_amenities` | 110 | Junction links |
| `seasonal_rates` | 24 | 3 per villa: Low (×0.85), High (×1.0), Peak (×1.4) |
| `availability_blocks` | 1 | Sample: Villa Tegal Sari 22-27 Dec, reason=maintenance, note="Annual pool resurfacing" |
| `admin_users` | 1 | Dev only: admin@balihaven.local |

### Foto Unsplash — kredit fotografer

Beberapa foto punya kredit fotografer terverifikasi (dari pencarian Unsplash):

| Photographer | Unsplash handle | Foto |
|---|---|---|
| Antonio Araujo | [@antonioaaaraujo](https://unsplash.com/@antonioaaaraujo) | 3 foto (villa aerial pools) |
| Polina Kuzovkova | [@p_kuzovkova](https://unsplash.com/@p_kuzovkova) | 1 foto (pool surrounded by trees) |
| Unsplash Contributors | — | 6 foto lain (numeric photo IDs perlu verifikasi via Unsplash API sebelum production) |

Untuk produksi: ganti `url` dengan R2 object URLs (upload foto sendiri), atau fetch Unsplash API untuk dapat numeric photo IDs yang akurat dan simpan di kolom `url`.

---

## Verifikasi lokal (hasil test)

```bash
# Listing dengan filter availability
GET /api/villas?availableFrom=2026-12-22&availableTo=2026-12-25&locale=id
→ 7 villa (Villa Tegal Sari di-exclude karena maintenance block)

GET /api/villas?availableFrom=2026-11-01&availableTo=2026-11-05&locale=id
→ 8 villa (no conflict)

# Detail
GET /api/villas/villa-petitenget-seminyak?locale=id
→ 4 bedrooms, 8 max guests, IDR 7.200.000, 5 images (cover=True), 14 amenities, 3 seasonal rates

# Availability check
GET /api/availability/{Villa Tegal Sari ID}?checkIn=2026-12-22&checkOut=2026-12-25
→ { available: false, conflicts: [{ reason: "maintenance", note: "Annual pool resurfacing" }] }

GET /api/availability/{Villa Tegal Sari ID}?checkIn=2026-11-01&checkOut=2026-11-05
→ { available: true, conflicts: [] }

# Pricing (peak season 5 nights)
GET /api/pricing/{Villa Petitenget ID}?checkIn=2026-12-22&checkOut=2026-12-27
→ 5 nights × IDR 10.080.000 (peak ×1.4) = subtotal IDR 50.400.000
  + cleaning IDR 500.000 + service IDR 400.000
  = TOTAL IDR 51.300.000, minNightsMet: true
```
