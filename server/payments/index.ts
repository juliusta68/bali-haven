/**
 * Payment provider factory — picks the right provider based on env.
 * For now only Midtrans is implemented; the interface allows adding
 * Xendit / manual providers later.
 */
import type { PaymentProvider } from './provider'
import { createMidtransProvider } from './midtrans'

export type { PaymentProvider } from './provider'
export type { CreateTransactionParams, PaymentTransaction, TransactionStatusResult } from './provider'

export function usePaymentProvider(env: Record<string, any>): PaymentProvider {
  // Default to Midtrans; env keys: MIDTRANS_SERVER_KEY, MIDTRANS_CLIENT_KEY
  if (!env.MIDTRANS_SERVER_KEY) {
    throw new Error(
      'MIDTRANS_SERVER_KEY is not set. Add it to .dev.vars (dev) or wrangler secret put (prod).',
    )
  }
  return createMidtransProvider({
    MIDTRANS_SERVER_KEY: env.MIDTRANS_SERVER_KEY,
    MIDTRANS_CLIENT_KEY: env.MIDTRANS_CLIENT_KEY || '',
    ENVIRONMENT: env.ENVIRONMENT,
  })
}

/**
 * Map Midtrans transaction_status → Bali Haven paymentStatus.
 * Midtrans statuses:
 *   capture, settlement → paid
 *   pending             → pending (user hasn't paid yet)
 *   deny, cancel, expire, failure → failed
 *   refund, partial_refund → refunded
 */
export function mapMidtransStatus(status: string): 'pending' | 'paid' | 'failed' | 'refunded' {
  switch (status) {
    case 'capture':
    case 'settlement':
      return 'paid'
    case 'pending':
      return 'pending'
    case 'deny':
    case 'cancel':
    case 'expire':
    case 'failure':
      return 'failed'
    case 'refund':
    case 'partial_refund':
      return 'refunded'
    default:
      return 'pending'
  }
}
