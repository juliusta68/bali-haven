/**
 * Bali Haven — Payment provider interface.
 *
 * Implementations:
 *   - MidtransSnapProvider (sandbox + production)
 *   - (future) XenditProvider, ManualProvider
 *
 * The interface is deliberately minimal: create a transaction, verify a
 * webhook signature, and fetch the current status. Everything else
 * (idempotency, booking state machine) is handled by the caller.
 */

export interface CreateTransactionParams {
  /** Booking reference — used as Midtrans `order_id` */
  orderId: string
  /** Total amount in IDR (integer) */
  grossAmountIdr: number
  /** Item details for the Midtrans Snap UI */
  itemDetails: Array<{
    id: string
    name: string
    price: number
    quantity: number
    brand?: string
    category?: string
  }>
  /** Guest contact info */
  customerDetails: {
    first_name: string
    last_name?: string
    email: string
    phone?: string
  }
  /** Callback URLs — Midtrans redirects here after payment */
  finishUrl: string
  /** Optional: enforce specific payment methods */
  enabledPayments?: string[]
}

export interface PaymentTransaction {
  /** Snap token — used by frontend to invoke `snap.pay(token)` */
  snapToken: string
  /** Snap redirect URL — fallback for non-JS flow */
  redirectUrl: string
  /** Order ID echoed back */
  orderId: string
}

export interface VerifySignatureParams {
  orderId: string
  statusCode: string
  /** Signature key received from Midtrans webhook */
  signatureKey: string
}

export interface TransactionStatusResult {
  orderId: string
  /** Midtrans transaction status: capture | settlement | pending | deny | expire | cancel */
  transactionStatus: string
  /** Midtrans fraud status: accept | challenge | deny */
  fraudStatus?: string
  /** Payment method used (credit_card, bank_transfer, qris, etc.) */
  paymentType?: string
  /** Gross amount as string (Midtrans returns string) */
  grossAmount?: string
  /** Transaction time ISO string */
  transactionTime?: string
}

export interface PaymentProvider {
  readonly name: string
  /** Create a Snap transaction — returns token + redirect URL */
  createTransaction(params: CreateTransactionParams): Promise<PaymentTransaction>
  /** Verify webhook signature — returns true if signature matches */
  verifySignature(params: VerifySignatureParams): Promise<boolean>
  /** Fetch current transaction status from provider */
  getTransactionStatus(orderId: string): Promise<TransactionStatusResult>
}
