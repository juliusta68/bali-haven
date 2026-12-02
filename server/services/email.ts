/**
 * Bali Haven — email service via Resend.
 *
 * API: POST https://api.resend.com/emails
 * Auth: Bearer RESEND_API_KEY
 *
 * In dev without RESEND_API_KEY, emails are logged to console instead of sent.
 */
import { formatIDR } from '#shared/utils'

export interface EmailMessage {
  to: string
  subject: string
  html: string
}

export interface BookingEmailData {
  reference: string
  villaName: string
  areaName: string
  checkIn: string
  checkOut: string
  nights: number
  guests: { adults: number; children: number; infants: number }
  guestName: string
  totalIdr: number
  viewToken: string
  siteUrl: string
  locale: 'id' | 'en'
}

export async function sendEmail(
  apiKey: string | undefined,
  from: string,
  message: EmailMessage,
): Promise<{ sent: boolean; id?: string; error?: string }> {
  if (!apiKey) {
    console.log('[email] RESEND_API_KEY not set — logging instead of sending')
    console.log('[email] To:', message.to)
    console.log('[email] Subject:', message.subject)
    console.log('[email] HTML length:', message.html.length)
    return { sent: false, error: 'RESEND_API_KEY not set (dev mode)' }
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
      }),
    })

    if (!res.ok) {
      const text = await res.text()
      return { sent: false, error: `Resend API ${res.status}: ${text}` }
    }

    const data = (await res.json()) as { id: string }
    return { sent: true, id: data.id }
  } catch (e) {
    return { sent: false, error: (e as Error).message }
  }
}

// =========================================================================
// Booking confirmation email template
// =========================================================================

export function buildBookingConfirmationEmail(data: BookingEmailData): EmailMessage {
  const { locale, reference, villaName, areaName, checkIn, checkOut, nights, guests, guestName, totalIdr, viewToken, siteUrl } = data

  const viewUrl = `${siteUrl}/booking/${viewToken}`

  const subject = locale === 'en'
    ? `Booking confirmed — ${reference} — Bali Haven`
    : `Booking dikonfirmasi — ${reference} — Bali Haven`

  const html = locale === 'en' ? buildEnTemplate(data, viewUrl) : buildIdTemplate(data, viewUrl)

  return { to: '', subject, html }
}

function buildIdTemplate(d: BookingEmailData, viewUrl: string): string {
  return `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8"><title>Konfirmasi Booking</title></head>
<body style="margin:0;padding:0;background:#f7f3ec;font-family:Inter,system-ui,sans-serif;color:#1c1b18;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ec;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fbf8f2;border:1px solid #e3d4b3;border-radius:10px;overflow:hidden;">
        <tr><td style="background:#1f3b2c;padding:32px 40px;text-align:center;">
          <h1 style="margin:0;font-family:Cormorant Garamond,Georgia,serif;font-size:32px;color:#f7f3ec;font-weight:500;">Bali Haven</h1>
          <p style="margin:4px 0 0;font-size:12px;color:#e6cf8a;letter-spacing:0.2em;text-transform:uppercase;">Villa mewah tropis di Bali</p>
        </td></tr>
        <tr><td style="padding:40px;">
          <p style="margin:0 0 8px;font-size:12px;color:#95793a;letter-spacing:0.2em;text-transform:uppercase;">Booking dikonfirmasi</p>
          <h2 style="margin:0 0 24px;font-family:Cormorant Garamond,Georgia,serif;font-size:28px;color:#1f3b2c;font-weight:500;">Terima kasih, ${d.guestName}!</h2>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#6b665d;">Pemesanan villa Anda telah dikonfirmasi. Berikut detail lengkap booking Anda:</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:#f1e9d6;border-radius:6px;padding:20px;">
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Referensi</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1c1b18;text-align:right;font-family:monospace;">${d.reference}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Villa</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1c1b18;text-align:right;">${d.villaName}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Area</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.areaName}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Check-in</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.checkIn}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Check-out</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.checkOut}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Malam</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.nights}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Tamu</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.guests.adults} dewasa${d.guests.children > 0 ? `, ${d.guests.children} anak` : ''}</td></tr>
            <tr><td colspan="2" style="padding:12px 0 0;border-top:1px solid #d2bb88;"></td></tr>
            <tr><td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1f3b2c;">Total</td><td style="padding:12px 0 0;font-size:20px;font-weight:600;color:#1f3b2c;text-align:right;font-family:Cormorant Garamond,Georgia,serif;">${formatIDR(d.totalIdr)}</td></tr>
          </table>

          <p style="margin:0 0 32px;font-size:14px;line-height:1.65;color:#6b665d;">Anda dapat melihat detail booking dan menghubungi tim concierge kapan saja melalui magic link di bawah ini:</p>

          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
            <a href="${viewUrl}" style="display:inline-block;background:#b89a4d;color:#1c1b18;padding:14px 32px;border-radius:6px;text-decoration:none;font-size:15px;font-weight:600;">Lihat Booking Saya</a>
          </td></tr></table>

          <p style="margin:32px 0 0;font-size:12px;color:#8a8478;text-align:center;">Magic link ini berlaku 7 hari. Jangan bagikan email ini kepada orang lain.</p>
          <p style="margin:8px 0 0;font-size:12px;color:#8a8478;text-align:center;">Link: ${viewUrl}</p>
        </td></tr>
        <tr><td style="background:#1f3b2c;padding:24px 40px;text-align:center;">
          <p style="margin:0;font-size:11px;color:#b0a99c;">© ${new Date().getFullYear()} Bali Haven — Asia/Makassar (UTC+8)</p>
          <p style="margin:4px 0 0;font-size:11px;color:#847d72;">hello@bali-haven.id · +62 812 3456 7890</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function buildEnTemplate(d: BookingEmailData, viewUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Booking Confirmation</title></head>
<body style="margin:0;padding:0;background:#f7f3ec;font-family:Inter,system-ui,sans-serif;color:#1c1b18;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ec;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#fbf8f2;border:1px solid #e3d4b3;border-radius:10px;overflow:hidden;">
        <tr><td style="background:#1f3b2c;padding:32px 40px;text-align:center;">
          <h1 style="margin:0;font-family:Cormorant Garamond,Georgia,serif;font-size:32px;color:#f7f3ec;font-weight:500;">Bali Haven</h1>
          <p style="margin:4px 0 0;font-size:12px;color:#e6cf8a;letter-spacing:0.2em;text-transform:uppercase;">Tropical luxury villas in Bali</p>
        </td></tr>
        <tr><td style="padding:40px;">
          <p style="margin:0 0 8px;font-size:12px;color:#95793a;letter-spacing:0.2em;text-transform:uppercase;">Booking confirmed</p>
          <h2 style="margin:0 0 24px;font-family:Cormorant Garamond,Georgia,serif;font-size:28px;color:#1f3b2c;font-weight:500;">Thank you, ${d.guestName}!</h2>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#6b665d;">Your villa booking has been confirmed. Here are your complete booking details:</p>

          <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:#f1e9d6;border-radius:6px;padding:20px;">
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Reference</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1c1b18;text-align:right;font-family:monospace;">${d.reference}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Villa</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1c1b18;text-align:right;">${d.villaName}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Area</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.areaName}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Check-in</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.checkIn}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Check-out</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.checkOut}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Nights</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.nights}</td></tr>
            <tr><td style="padding:6px 0;font-size:14px;color:#6b665d;">Guests</td><td style="padding:6px 0;font-size:14px;color:#1c1b18;text-align:right;">${d.guests.adults} adults${d.guests.children > 0 ? `, ${d.guests.children} children` : ''}</td></tr>
            <tr><td colspan="2" style="padding:12px 0 0;border-top:1px solid #d2bb88;"></td></tr>
            <tr><td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1f3b2c;">Total</td><td style="padding:12px 0 0;font-size:20px;font-weight:600;color:#1f3b2c;text-align:right;font-family:Cormorant Garamond,Georgia,serif;">${formatIDR(d.totalIdr)}</td></tr>
          </table>

          <p style="margin:0 0 32px;font-size:14px;line-height:1.65;color:#6b665d;">You can view your booking details and contact our concierge team anytime via the magic link below:</p>

          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
            <a href="${viewUrl}" style="display:inline-block;background:#b89a4d;color:#1c1b18;padding:14px 32px;border-radius:6px;text-decoration:none;font-size:15px;font-weight:600;">View My Booking</a>
          </td></tr></table>

          <p style="margin:32px 0 0;font-size:12px;color:#8a8478;text-align:center;">This magic link is valid for 7 days. Do not share this email with others.</p>
          <p style="margin:8px 0 0;font-size:12px;color:#8a8478;text-align:center;">Link: ${viewUrl}</p>
        </td></tr>
        <tr><td style="background:#1f3b2c;padding:24px 40px;text-align:center;">
          <p style="margin:0;font-size:11px;color:#b0a99c;">© ${new Date().getFullYear()} Bali Haven — Asia/Makassar (UTC+8)</p>
          <p style="margin:4px 0 0;font-size:11px;color:#847d72;">hello@bali-haven.id · +62 812 3456 7890</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}
