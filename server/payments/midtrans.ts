/**
 * Midtrans Snap payment provider.
 *
 * Sandbox base URL:  https://app.sandbox.midtrans.com/snap/v1/transactions
 * Production URL:    https://app.midtrans.com/snap/v1/transactions
 *
 * Auth: HTTP Basic with server key (base64(server_key + ":"))
 *
 * Webhook signature verification:
 *   SHA512(order_id + status_code + server_key) == signature_key
 *
 * Status API:
 *   GET https://api.sandbox.midtrans.com/v2/{order_id}/status
 *   Auth: Basic with server key
 *
 * Docs: https://docs.midtrans.com/en/snap/overview
 */
import type {
  PaymentProvider,
  CreateTransactionParams,
  PaymentTransaction,
  VerifySignatureParams,
  TransactionStatusResult,
} from './provider'

export interface MidtransConfig {
  /** Server key — keep in .dev.vars / wrangler secret */
  serverKey: string
  /** Client key — for frontend Snap.js */
  clientKey: string
  /** Sandbox or production */
  environment: 'sandbox' | 'production'
}

const SNAP_URLS = {
  sandbox: 'https://app.sandbox.midtrans.com/snap/v1/transactions',
  production: 'https://app.midtrans.com/snap/v1/transactions',
}

const STATUS_URLS = {
  sandbox: 'https://api.sandbox.midtrans.com/v2',
  production: 'https://api.midtrans.com/v2',
}

export class MidtransSnapProvider implements PaymentProvider {
  readonly name = 'midtrans'

  constructor(private config: MidtransConfig) {}

  private get snapUrl() {
    return SNAP_URLS[this.config.environment]
  }

  private get statusUrl() {
    return STATUS_URLS[this.config.environment]
  }

  /** Basic auth header value: base64(serverKey + ":") */
  private get authHeader() {
    return 'Basic ' + btoa(this.config.serverKey + ':')
  }

  async createTransaction(params: CreateTransactionParams): Promise<PaymentTransaction> {
    const body = {
      transaction_details: {
        order_id: params.orderId,
        gross_amount: params.grossAmountIdr,
      },
      item_details: params.itemDetails,
      customer_details: params.customerDetails,
      callbacks: {
        finish: params.finishUrl,
      },
      ...(params.enabledPayments
        ? { enabled_payments: params.enabledPayments }
        : {}),
    }

    const res = await fetch(this.snapUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.authHeader,
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Midtrans createTransaction failed (${res.status}): ${text}`)
    }

    const data = (await res.json()) as { token: string; redirect_url: string }
    return {
      snapToken: data.token,
      redirectUrl: data.redirect_url,
      orderId: params.orderId,
    }
  }

  /**
   * Verify webhook signature.
   * Midtrans sends `signature_key` = SHA512(order_id + status_code + server_key)
   */
  async verifySignature(params: VerifySignatureParams): Promise<boolean> {
    const expected = await sha512(
      params.orderId + params.statusCode + this.config.serverKey,
    )
    // Constant-time comparison
    if (expected.length !== params.signatureKey.length) return false
    let diff = 0
    for (let i = 0; i < expected.length; i++) {
      diff |= expected.charCodeAt(i) ^ params.signatureKey.charCodeAt(i)
    }
    return diff === 0
  }

  async getTransactionStatus(orderId: string): Promise<TransactionStatusResult> {
    const res = await fetch(`${this.statusUrl}/${orderId}/status`, {
      headers: { Authorization: this.authHeader, Accept: 'application/json' },
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Midtrans getStatus failed (${res.status}): ${text}`)
    }

    const data = (await res.json()) as {
      order_id: string
      transaction_status: string
      fraud_status?: string
      payment_type?: string
      gross_amount?: string
      transaction_time?: string
    }

    return {
      orderId: data.order_id,
      transactionStatus: data.transaction_status,
      fraudStatus: data.fraud_status,
      paymentType: data.payment_type,
      grossAmount: data.gross_amount,
      transactionTime: data.transaction_time,
    }
  }
}

// =========================================================================
// SHA-512 helper using Web Crypto (available in Cloudflare Workers)
// =========================================================================
async function sha512(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hash = await crypto.subtle.digest('SHA-512', data)
  const bytes = new Uint8Array(hash)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// =========================================================================
// Factory — build from Cloudflare env bindings
// =========================================================================

export function createMidtransProvider(env: {
  MIDTRANS_SERVER_KEY: string
  MIDTRANS_CLIENT_KEY: string
  ENVIRONMENT?: string
}): MidtransSnapProvider {
  const environment: 'sandbox' | 'production' =
    env.ENVIRONMENT === 'production' ? 'production' : 'sandbox'
  return new MidtransSnapProvider({
    serverKey: env.MIDTRANS_SERVER_KEY,
    clientKey: env.MIDTRANS_CLIENT_KEY,
    environment,
  })
}
