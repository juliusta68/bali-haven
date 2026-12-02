# Bali Haven — Booking Flow & Payment Testing

> Phase 5: End-to-end booking flow with Midtrans Snap sandbox, Resend email, and magic link.

---

## Arsitektur booking flow

```
Guest → /villas/[slug] → click "Book"
      → /booking/[slug]         (step 1: dates + guests → live pricing)
      → /booking/[slug]/guest   (step 2: guest data)
      → /booking/[slug]/review  (step 3: review + pay)
            ↓ POST /api/bookings (atomic: check + insert booking + availability_block)
            ↓ POST /api/bookings/[ref]/pay (Midtrans Snap token)
            ↓ Redirect to Midtrans Snap URL
      → Midtrans payment page (sandbox)
            ↓ Webhook POST /api/webhooks/midtrans (verify sig + idempotent + update booking + email)
      → /booking/confirm/[ref]  (confirmation page)
            ↓ Email sent via Resend with magic link
      → /booking/[token]        (magic link — view booking anytime)
```

---

## Setup Midtrans Sandbox

### 1. Daftar akun Midtrans sandbox

- Buka https://dashboard.sandbox.midtrans.com/register
- Setelah verifikasi, buka **Settings → Access Keys**
- Catat **Server Key** (`SB-Mid_server-...`) dan **Client Key** (`SB-Mid_client-...`)

### 2. Konfigurasi webhook

- Buka **Settings → Notification URLs**
- Set **Payment Notification URL** → `https://your-domain.workers.dev/api/webhooks/midtrans`
- Set **Finish Redirect URL** → `https://your-domain.workers.dev/booking/confirm/{order_id}`
  (Midtrans akan replace `{order_id}` dengan reference booking)
- Set **Error Redirect URL** → sama dengan Finish

### 3. Set environment variables

**Lokal dev** — copy `.dev.vars.example` ke `.dev.vars`:

```bash
cp .dev.vars.example .dev.vars
```

Edit `.dev.vars`:

```
MIDTRANS_SERVER_KEY=SB-Mid_server_YOUR_ACTUAL_KEY
MIDTRANS_CLIENT_KEY=SB-Mid_client_YOUR_ACTUAL_KEY
RESEND_API_KEY=re_YOUR_RESEND_KEY
BOOKING_FROM_EMAIL=Bali Haven <bookings@your-verified-domain.com>
PUBLIC_SITE_URL=http://localhost:8787
```

**Production** — set via wrangler secret:

```bash
pnpm wrangler secret put MIDTRANS_SERVER_KEY --env production
pnpm wrangler secret put MIDTRANS_CLIENT_KEY --env production
pnpm wrangler secret put RESEND_API_KEY --env production
pnpm wrangler secret put BOOKING_FROM_EMAIL --env production
```

### 4. Kartu kredit test (sandbox)

Midtrans menyediakan kartu test untuk berbagai skenario:

| Skenario | Nomor Kartu | Hasil |
|---|---|---|
| **Sukses** | `4811 1111 1111 1114` | settlement ✅ |
| **Sukses (3DS)** | `4811 1111 1111 1114` + 3DS challenge | settlement |
| **Deny** | `4911 1111 1111 1113` | deny |
| **Challenge (fraud)** | `4911 1111 1111 1129` | challenge |

- **CVV**: `123`
- **Expiry**: bulan/tahun depan (contoh: `12/30`)
- **OTP 3DS**: `112233`

---

## Testing flow end-to-end

### A. Test di mock mode (tanpa Midtrans keys)

Jika `MIDTRANS_SERVER_KEY` tidak diset, sistem berjalan dalam **mock mode**:

```bash
pnpm build
pnpm preview  # wrangler dev di :8787
```

Test booking:

```bash
# 1. Get villa ID
VILLA_ID=$(curl -s http://localhost:8787/api/villas/featured?locale=id&limit=1 | jq -r '.data.items[0].id')

# 2. Create booking
curl -X POST http://localhost:8787/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "villaId": "'$VILLA_ID'",
    "checkIn": "2026-11-10",
    "checkOut": "2026-11-15",
    "adults": 4,
    "children": 0,
    "infants": 0,
    "guest": {
      "name": "Test Guest",
      "email": "test@example.com",
      "phone": "+628123456789",
      "locale": "id"
    }
  }'
# → { ok: true, data: { reference: "BH-26-XXXXX", viewToken: "...", pricing: {...} } }

# 3. Initiate payment (mock)
curl -X POST http://localhost:8787/api/bookings/BH-26-XXXXX/pay
# → { ok: true, data: { provider: "mock", mockMode: true, redirectUrl: "...?mock=1" } }
```

### B. Test dengan Midtrans sandbox

Setelah `MIDTRANS_SERVER_KEY` di `.dev.vars`:

1. **Jalankan wrangler dev:**
   ```bash
   pnpm preview
   ```

2. **Buka browser** → `http://localhost:8787`

3. **Pilih villa** → click "Pesan" → isi 3 langkah booking

4. **Di step 3**, click "Bayar sekarang" → redirect ke Midtrans Snap

5. **Di Snap page**, pilih metode pembayaran:
   - Credit Card → masukkan `4811 1111 1111 1114`, CVV `123`, expiry `12/30`
   - Atau Virtual Account, QRIS, dll

6. **Setelah bayar**, Midtrans redirect ke `/booking/confirm/BH-26-XXXXX`

7. **Webhook** diterima di `/api/webhooks/midtrans`:
   - Signature diverifikasi (SHA512)
   - Booking status: `pending` → `confirmed`
   - Payment status: `pending` → `paid`
   - Email konfirmasi dikirim via Resend
   - KV idempotency key diset (24h TTL)

8. **Magic link** dari email → `/booking/[token]` → view booking

### C. Test webhook manual

Jika webhook tidak ter-trigger otomatis (misal ngrok belum setup):

```bash
# Compute signature manually
ORDER_ID="BH-26-XXXXX"
STATUS_CODE="200"
SERVER_KEY="SB-Mid_server_YOUR_KEY"
SIGNATURE=$(echo -n "${ORDER_ID}${STATUS_CODE}${SERVER_KEY}" | sha512sum | awk '{print $1}')

curl -X POST http://localhost:8787/api/webhooks/midtrans \
  -H "Content-Type: application/json" \
  -d '{
    "order_id": "'$ORDER_ID'",
    "status_code": "200",
    "transaction_status": "settlement",
    "signature_key": "'$SIGNATURE'",
    "payment_type": "credit_card"
  }'
# → { ok: true }
```

Verifikasi booking confirmed:

```bash
curl http://localhost:8787/api/bookings/$ORDER_ID
# → status: "confirmed", paymentStatus: "paid"
```

### D. Test idempotency

Kirim webhook yang sama 2x → hanya diproses sekali:

```bash
# First call → processes
curl -X POST .../api/webhooks/midtrans -d '{...}'
# → { ok: true }

# Second call → idempotent skip
curl -X POST .../api/webhooks/midtrans -d '{...}'
# → { ok: true, idempotent: true }
```

### E. Test anti double-booking

```bash
# Booking 1: Nov 10-15
curl -X POST .../api/bookings -d '{ checkIn: "2026-11-10", checkOut: "2026-11-15", ... }'
# → ✅ created

# Booking 2: Nov 12-14 (overlaps)
curl -X POST .../api/bookings -d '{ checkIn: "2026-11-12", checkOut: "2026-11-14", ... }'
# → ❌ 409 not_available
```

### F. Test pending expiry (Cron)

Booking pending di-hold 15 menit. Setelah itu, Cron Trigger `*/5 * * * *` me-release:

```bash
# Create booking (pending, expires in 15 min)
curl -X POST .../api/bookings -d '{...}'

# Simulate time passing — manually expire via DB update:
# (in dev, you can wait 15 min OR trigger cron manually)
curl http://localhost:8787/cdn-cgi/local/scheduled
# → { ok: true, released: N }

# Verify booking expired
curl .../api/bookings/BH-26-XXXXX
# → status: "expired"
```

---

## Resend email setup

### 1. Daftar Resend

- Buka https://resend.com → sign up
- Verifikasi domain Anda (`bali-haven.id`) di **Domains → Add Domain**
- Atau pakai `onboarding@resend.dev` untuk testing (hanya ke email Anda sendiri)

### 2. Buat API key

- **API Keys → Create API Key**
- Copy `re_...` key
- Set di `.dev.vars`: `RESEND_API_KEY=re_...`

### 3. Test email

Setelah webhook Midtrans men-trigger payment confirmation, email akan dikirim.

Tanpa `RESEND_API_KEY`, email di-log ke console (dev mode):

```
[email] RESEND_API_KEY not set — logging instead of sending
[email] To: sarah.test@example.com
[email] Subject: Booking dikonfirmasi — BH-26-XXXXX
[email] HTML length: 3421
```

---

## Rate limiting

Endpoint `POST /api/bookings` di-rate-limit via KV:

- **Limit**: 5 booking per menit per IP
- **Window**: 60 detik
- **Headers**: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- **429 response**: `Retry-After` header + JSON error

Test:

```bash
for i in {1..6}; do
  curl -X POST .../api/bookings -d '{...}' -w "%{http_code}\n"
done
# → 200, 200, 200, 200, 200, 429
```

---

## Pricing calculation

Lihat `shared/pricing.ts` dan `test/pricing.test.ts` (38 unit tests).

Formula:
```
subtotal       = Σ per-night price (seasonal or base)
extraGuestFee  = max(0, guests - baseGuestsIncluded) × extraGuestFeeIdr × nights
cleaningFee    = villa.cleaningFeeIdr (fixed, NOT taxed)
serviceFee     = villa.serviceFeeIdr (fixed, taxed)
taxableAmount  = subtotal + extraGuestFee + serviceFee
tax            = round(taxableAmount × taxRateBps / 10000)  // 1000 bps = 10%
total          = subtotal + extraGuestFee + cleaningFee + serviceFee + tax
```

Run tests:
```bash
pnpm test          # 38 tests
pnpm test:coverage # with coverage report
```

---

## Cron triggers

| Schedule | Handler | Tujuan |
|---|---|---|
| `*/5 * * * *` | `release-pending-bookings` | Release availability_blocks untuk booking pending yang expires_at < now |
| `0 0 * * *` | `daily-booking-reminder` | Kirim reminder check-in untuk confirmed bookings |
| `0 18 * * 0` | `weekly-digest` | Weekly digest untuk villa owners |

Test cron lokal:
```bash
curl http://localhost:8787/cdn-cgi/local/scheduled
# → { ok: true }
```

---

## File structure Phase 5

```
shared/
├── pricing.ts                    # Pure pricing module (38 unit tests)
└── pricing.test.ts               # ← test/pricing.test.ts

test/
└── pricing.test.ts               # 38 Vitest cases

server/
├── payments/
│   ├── provider.ts               # PaymentProvider interface
│   ├── midtrans.ts               # MidtransSnapProvider (sandbox + prod)
│   └── index.ts                  # Factory + status mapper
├── services/
│   └── email.ts                  # Resend client + booking confirmation template (ID/EN)
├── utils/
│   └── rateLimit.ts              # KV-based rate limiter
├── api/
│   ├── bookings/
│   │   ├── index.post.ts         # POST /api/bookings (atomic create)
│   │   ├── [reference].get.ts    # GET /api/bookings/:ref
│   │   ├── [reference]/pay.post.ts  # POST /api/bookings/:ref/pay
│   │   └── by-token/[token].get.ts  # GET /api/bookings/by-token/:token (magic link)
│   └── webhooks/
│       └── midtrans.post.ts      # POST /api/webhooks/midtrans
├── tasks/
│   └── release-pending-bookings.ts  # Cron */5 min
└── database/schema/index.ts      # +6 columns (extra_guest_fee, tax, expires_at, view_token)

app/
├── composables/
│   ├── useBookingFlow.ts         # Multi-step state, sessionStorage persistence
│   └── useAvailabilityCalendar.ts
├── components/
│   ├── BhStepper.vue             # 3-step progress indicator
│   ├── GuestCounter.vue          # +/- stepper for guest counts
│   └── (all Phase 3-4 components)
└── pages/
    └── booking/
        ├── [villaSlug]/
        │   ├── index.vue         # Step 1: dates + guests
        │   ├── guest.vue         # Step 2: guest data
        │   └── review.vue        # Step 3: summary + pay
        ├── confirm/
        │   └── [reference].vue   # Confirmation page
        └── [token].vue           # Magic link view
```
