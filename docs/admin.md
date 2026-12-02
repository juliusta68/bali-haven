# Bali Haven — Admin Console

> Phase 6: Protected `/admin` dashboard with villa CRUD, calendar management, and booking management.

---

## Cara membuat user admin pertama

### Lokal (dev)

```bash
# 1. Pastikan database sudah di-migrate + seeded
pnpm db:migrate:local
pnpm db:seed

# 2. Buat admin user
pnpm create-admin --email=admin@bali-haven.id --name="Bali Haven Admin" --password=YourSecurePass123

# Output:
# [create-admin] ✅ Admin user created:
#   id:       7PORUKF5zY
#   email:    admin@bali-haven.id
#   name:     Bali Haven Admin
#   role:     admin

# 3. Jalankan dev server
pnpm preview  # atau pnpm dev

# 4. Login di http://localhost:8787/admin/login
#    Email: admin@bali-haven.id
#    Password: YourSecurePass123
```

Password requirements: minimum 8 karakter. Gunakan password kuat untuk production.

### Remote (production D1)

Untuk membuat admin di D1 production, ada dua cara:

**Cara A — Via wrangler d1 execute (manual SQL):**

```bash
# Generate bcrypt hash locally
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('YourSecurePass123', 10))"

# Insert via wrangler
pnpm wrangler d1 execute bali-haven-db --remote --env production --command="INSERT INTO admin_users (id, email, name, role, password_hash, active, created_at, updated_at) VALUES ('$(node -e \"console.log(require('nanoid').nanoid(10))\")', 'admin@bali-haven.id', 'Bali Haven Admin', 'admin', '\$2a\$10\$YOUR_HASH_HERE', 1, unixepoch() * 1000, unixepoch() * 1000);"
```

**Cara B — Via temporary Worker endpoint (recommended for first deploy):**

Create a one-time `/api/admin/setup` endpoint that's disabled after first use. For simplicity, use method A.

---

## Admin console features

### Auth & security

| Fitur | Implementasi |
|---|---|
| Login | `POST /api/admin/login` — email + password, bcrypt verify |
| Session | nuxt-auth-utils cookie session (24h TTL), encrypted dengan `NUXT_SESSION_PASSWORD` |
| Server middleware | `server/middleware/01-admin-auth.ts` — protect semua `/api/admin/**` (kecuali `/login`) |
| Client middleware | `app/middleware/admin.ts` — protect `/admin/**` pages, redirect ke `/admin/login` |
| Rate limit | 5 login attempts per menit per IP (KV-based) |
| Password hashing | bcryptjs (10 rounds, pure JS — Workers-safe) |

### Dashboard (`/admin`)

Stats cards:
- **Total villas** — published count
- **Bookings this month** — count
- **Revenue this month** — sum of confirmed booking totals (IDR)
- **Occupancy** — approximate % (overlapping booking blocks vs total villa-nights)

Lists:
- Today's check-ins (confirmed bookings with check_in = today)
- Today's check-outs (confirmed bookings with check_out = today)
- Recent bookings (last 5, with status badges + links)

### Villa CRUD (`/admin/villas`)

| Page | Fitur |
|---|---|
| List | Table: name, area, bedrooms, price, status badge (Live/Draft/Deleted), edit link |
| New | Form: slug, area, bedrooms, bathrooms, max guests, base price → creates draft |
| Edit | 4 tabs: Content, Photos, Amenities, Pricing |
| Edit → Content | Core fields (slug, bedrooms, size, address, published, featured) + ID/EN translations (name, summary, description) |
| Edit → Photos | Multi-upload to R2 (JPEG/PNG/WebP/AVIF, max 5MB/file, max 10 files), reorder (up/down), set cover, delete |
| Edit → Amenities | Checkbox grid grouped by category (general/kitchen/outdoor/service) |
| Edit → Pricing | basePrice, cleaningFee, serviceFee, extraGuestFee, baseGuestsIncluded, taxRateBps, minNights, maxNights |

### Calendar management (`/admin/villas/[id]/calendar`)

| Section | Fitur |
|---|---|
| Seasonal rates | Add rate (name, start, end, price, min nights) + list with delete |
| Availability blocks | Add block (start, end, reason: maintenance/owner/holiday, note) + list with delete |
| Calendar preview | Month grid showing availability + price per day (read-only) |

### Booking management (`/admin/bookings`)

| Page | Fitur |
|---|---|
| List | Filter by status (all/pending/confirmed/completed/cancelled/expired), table with reference, guest, villa, dates, total, status, pagination |
| Detail | Full booking info: guest, villa, dates, guests, pricing breakdown, notes + status change sidebar |

Status transitions:
- `pending` → `confirmed` | `cancelled`
- `confirmed` → `completed` | `cancelled`
- Cancelling releases the availability_block automatically

---

## API endpoints (admin)

| Method | Path | Tujuan |
|---|---|---|
| POST | `/api/admin/login` | Login (rate limited) |
| POST | `/api/admin/logout` | Clear session |
| GET | `/api/admin/session` | Check current session |
| GET | `/api/admin/dashboard` | Dashboard stats |
| GET | `/api/admin/villas` | List all villas (incl. unpublished) |
| POST | `/api/admin/villas` | Create villa |
| GET | `/api/admin/villas/[id]` | Get villa for editing |
| PUT | `/api/admin/villas/[id]` | Update villa + translations |
| DELETE | `/api/admin/villas/[id]` | Soft-delete villa |
| POST | `/api/admin/villas/[id]/images` | Upload images to R2 |
| PUT | `/api/admin/images/[id]` | Update image (alt, position, cover) |
| DELETE | `/api/admin/images/[id]` | Delete image (D1 + R2) |
| POST | `/api/admin/villas/[id]/rates` | Add seasonal rate |
| DELETE | `/api/admin/rates/[id]` | Delete rate |
| POST | `/api/admin/villas/[id]/blocks` | Add availability block |
| DELETE | `/api/admin/blocks/[id]` | Delete block |
| GET | `/api/admin/bookings` | List bookings (with status filter) |
| GET | `/api/admin/bookings/[id]` | Booking detail by ID |
| PUT | `/api/admin/bookings/[id]` | Change booking status |

---

## R2 image upload

| Constraint | Value |
|---|---|
| Accepted types | image/jpeg, image/png, image/webp, image/avif |
| Max file size | 5 MB |
| Max files per upload | 10 |
| R2 key format | `villas/{villaId}/{nanoid}.{ext}` |
| Public URL | `{siteUrl}/api/media/{r2Key}` (served via proxy) |

Upload flow:
1. Admin selects files via file input
2. Client validates type + size
3. `POST /api/admin/villas/[id]/images` (multipart form data)
4. Server validates again, uploads each to R2 via `env.R2.put(key, data)`
5. Inserts `villa_images` row with metadata
6. First uploaded image auto-set as cover

---

## File structure Phase 6

```
server/
├── utils/
│   ├── auth.ts                   # hashPassword, verifyPassword, loginAdmin, requireAdmin
│   └── rateLimit.ts              # (from Phase 5)
├── middleware/
│   └── 01-admin-auth.ts          # protect /api/admin/**
├── api/admin/
│   ├── login.post.ts             # login (rate limited)
│   ├── logout.post.ts
│   ├── session.get.ts
│   ├── dashboard.get.ts
│   ├── villas/
│   │   ├── index.get.ts          # list all
│   │   ├── index.post.ts         # create
│   │   ├── [id].get.ts           # get for edit
│   │   ├── [id].put.ts           # update
│   │   ├── [id].delete.ts        # soft delete
│   │   ├── [id]/images/post.ts   # R2 upload
│   │   ├── [id]/rates/post.ts    # add seasonal rate
│   │   └── [id]/blocks/post.ts   # add availability block
│   ├── images/[id].put.ts        # update image
│   ├── images/[id].delete.ts     # delete image
│   ├── rates/[id].delete.ts
│   ├── blocks/[id].delete.ts
│   └── bookings/
│       ├── index.get.ts          # list with filter
│       └── [id].get.ts           # detail by ID
│       └── [id].put.ts           # change status
app/
├── middleware/admin.ts           # protect /admin/** pages
├── layouts/admin.vue             # sidebar + topbar layout
├── components/
│   ├── AdminNavLink.vue
│   ├── StatCard.vue
│   ├── AdminVillaContentForm.vue
│   ├── AdminVillaPhotos.vue
│   ├── AdminVillaAmenities.vue
│   └── AdminVillaPricing.vue
└── pages/admin/
    ├── login.vue
    ├── index.vue                 # dashboard
    ├── villas/
    │   ├── index.vue             # villa list
    │   ├── new.vue               # create form
    │   └── [id].vue              # edit (tabs)
    │       └── calendar.vue      # calendar management
    └── bookings/
        ├── index.vue             # list with filter
        └── [id].vue              # detail + status change
scripts/
└── create-admin.ts               # CLI: create first admin user
```
