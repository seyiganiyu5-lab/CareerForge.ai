import { createHmac, timingSafeEqual } from 'crypto';
import { isBillingCycle } from './prices';
import type { OrganizationInvoice, Payment } from '@prisma/client';
import { db } from '@/lib/db';
import { createNotification } from '@/lib/notifications';
import { applyInvoicePaid } from '@/lib/enterprise/invoices';
import { grantPaidPeriod } from './grant';

/**
 * SasPay (https://docs.saspay.me): hosted checkout for mobile money (Orange
 * Money, MTN MoMo, Wave, Moov Money, ...) and cards. Only routes in SasPay's
 * OpenAPI spec are used. SasPay has no recurring billing API, so a plan is a
 * prepaid month or year and renewing is a new checkout (reminders already exist).
 *
 * Sandbox or live is decided by the base URL, never by the key prefix: a
 * sk_test_ key sent to the live URL moves real money. Live needs SASPAY_MODE=live.
 */
const BASE_URL = {
  test: 'https://sandbox-api.saspay.me/api/v1',
  live: 'https://api.saspay.me/api/v1',
} as const;

export function saspayMode(): 'test' | 'live' {
  return process.env.SASPAY_MODE === 'live' ? 'live' : 'test';
}

export function isSaspayConfigured(): boolean {
  return Boolean(process.env.SASPAY_API_KEY);
}

type CallResult<T> = { ok: true; data: T } | { ok: false; status: number; code?: string; message?: string };

async function saspay<T>(path: string, init?: RequestInit): Promise<CallResult<T>> {
  const key = process.env.SASPAY_API_KEY;
  if (!key) return { ok: false, status: 0, code: 'not_configured' };
  let response: Response;
  try {
    response = await fetch(`${BASE_URL[saspayMode()]}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...init?.headers },
      cache: 'no-store',
    });
  } catch (error) {
    console.error(`[billing] SasPay ${path}: network error`, error);
    return { ok: false, status: 0, code: 'network_error' };
  }
  const body = await response.json().catch(() => null);
  // Responses come either wrapped ({ success, data, code }) or bare
  const data = body && typeof body === 'object' && 'success' in body && 'data' in body ? body.data : body;
  if (!response.ok || (body && body.success === false)) {
    const err = body?.error ?? body;
    const code = typeof err?.code === 'string' ? err.code : undefined;
    // Never log the key or the request body; the code and message are enough
    console.error(`[billing] SasPay ${path}: HTTP ${response.status} ${code ?? ''} ${err?.message ?? ''}`.trim());
    return { ok: false, status: response.status, code, message: err?.message };
  }
  return { ok: true, data: data as T };
}

/** Amounts are stored in the subunit (x100); SasPay wants decimal strings like "4900.00". */
export function toDecimal(subunit: number): string {
  return (subunit / 100).toFixed(2);
}

export function fromDecimal(value: string | number | null | undefined): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export interface CheckoutSession {
  id: string;
  checkout_url: string;
  status: string; // PENDING, PAID, EXPIRED, CANCELLED
}

/** POST /checkout-sessions/ — a hosted page where the customer picks mobile money or card. */
export function createCheckoutSession(input: {
  amount: number; // subunit (x100)
  currency: string;
  description: string;
  customerEmail: string;
  customerName: string;
  returnUrl: string;
  metadata: Record<string, string>;
  // DEDUCTED: the price already includes the fee (plans, see withFees).
  // ADD_ON: SasPay adds its fee on top for the payer (organisation invoices).
  feeChargeMode: 'DEDUCTED' | 'ADD_ON';
}) {
  return saspay<CheckoutSession>('/checkout-sessions/', {
    method: 'POST',
    body: JSON.stringify({
      amount: toDecimal(input.amount),
      currency: input.currency,
      description: input.description,
      customer_email: input.customerEmail,
      customer_name: input.customerName,
      return_url: input.returnUrl,
      metadata: input.metadata,
      fee_charge_mode: input.feeChargeMode,
      // No expires_at: it would come from this server's clock, and a clock
      // that is off makes SasPay see the session as already expired
    }),
  });
}

interface CheckoutStatus {
  id: string;
  status: string; // PENDING, PAID, EXPIRED, CANCELLED
  transaction_id: string | null;
  transaction_status: string | null; // PENDING, SUCCESS, FAILED
}

interface VerifiedTransaction {
  id: string;
  status: string; // PENDING, SUCCESS, FAILED
  requested_amount: string;
  currency: string;
  updated_at?: string;
}

/**
 * SasPay signs webhooks with HMAC-SHA256 (hex) of "{timestamp}.{raw body}",
 * keyed with the webhook's signing secret. Older than 5 minutes is refused,
 * so a captured request can't be replayed.
 */
export function isValidSaspaySignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (!signature || !timestamp || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex'));
  const given = Buffer.from(signature.toLowerCase());
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export type ReconcileResult =
  | { state: 'paid'; alreadyProcessed: boolean }
  | { state: 'pending' }
  | { state: 'failed'; reason: string }
  | { state: 'error'; reason: string };

type SessionCheck =
  | { state: 'paid'; transactionId: string; paidAt: Date }
  | { state: 'pending'; declinedTransactionId?: string }
  | { state: 'failed'; reason: string }
  | { state: 'error'; reason: string };

/**
 * Is this checkout really paid? Only when SasPay says the session is PAID and
 * the transaction itself verifies as SUCCESS. The session amount was fixed by
 * us; a transaction for less in the same currency is still refused.
 */
async function checkSession(sessionId: string, expected: { amount: number; currency: string }): Promise<SessionCheck> {
  const session = await saspay<CheckoutStatus>(`/checkout-sessions/${encodeURIComponent(sessionId)}/status/`);
  if (!session.ok) return { state: 'error', reason: 'Could not reach SasPay' };
  const s = session.data;

  if (s.status === 'EXPIRED' || s.status === 'CANCELLED') return { state: 'failed', reason: s.status.toLowerCase() };
  if (s.status !== 'PAID' || !s.transaction_id) {
    // A declined attempt: the hosted page lets the payer try again
    return { state: 'pending', declinedTransactionId: s.transaction_status === 'FAILED' && s.transaction_id ? s.transaction_id : undefined };
  }

  const verified = await saspay<VerifiedTransaction>(`/payments/${encodeURIComponent(s.transaction_id)}/verify/`);
  if (!verified.ok) return { state: 'error', reason: 'Could not verify the payment' };
  const tx = verified.data;
  if (tx.status !== 'SUCCESS') return tx.status === 'FAILED' ? { state: 'failed', reason: 'failed' } : { state: 'pending' };

  const paid = fromDecimal(tx.requested_amount);
  if (tx.currency === expected.currency && (paid === null || paid < expected.amount)) {
    console.error(`[billing] SasPay session ${sessionId}: paid ${tx.requested_amount} ${tx.currency}, expected ${toDecimal(expected.amount)}`);
    return { state: 'error', reason: 'Payment amount does not match the price' };
  }
  return { state: 'paid', transactionId: s.transaction_id, paidAt: new Date(tx.updated_at || Date.now()) };
}

/**
 * Bring a SasPay payment row up to date with SasPay and give the plan once it
 * is really paid (see checkSession). Used by the return page and the webhook;
 * safe to run any number of times, the plan is given once.
 */
export async function reconcileSaspayPayment(payment: Payment): Promise<ReconcileResult> {
  if (payment.provider !== 'saspay' || !payment.provider_transaction_id) {
    return { state: 'error', reason: 'Not a SasPay payment' };
  }
  if (payment.status === 'successful') return { state: 'paid', alreadyProcessed: true };
  if (payment.status !== 'pending') return { state: 'failed', reason: payment.status };

  const check = await checkSession(payment.provider_transaction_id, payment);
  if (check.state === 'failed') {
    if (check.reason !== 'failed') {
      await db.payment.updateMany({ where: { id: payment.id, status: 'pending' }, data: { status: 'failed' } });
    }
    return check;
  }
  if (check.state === 'error') return check;
  if (check.state === 'pending') {
    if (check.declinedTransactionId) {
      // Tell them once per declined transaction
      await createNotification(payment.user_id, {
        type: 'payment_failed',
        key: `payfail:${check.declinedTransactionId}`,
        data: {},
        link: '/billing',
      }).catch((err) => console.error('Payment failed notification failed:', err));
    }
    return { state: 'pending' };
  }

  if (!payment.plan_id) return { state: 'error', reason: 'Payment is missing plan details' };
  const plan = await db.plan.findUnique({ where: { id: payment.plan_id } });
  if (!plan || plan.name === 'free') return { state: 'error', reason: 'Plan not found' };

  // Claim the row: only one of (return page, webhook, retry) gets to give the plan
  const claimed = await db.payment.updateMany({
    where: { id: payment.id, status: 'pending' },
    data: {
      status: 'successful',
      transaction_reference: check.transactionId,
      payment_method: 'saspay',
      paid_at: check.paidAt,
    },
  });
  if (claimed.count === 0) return { state: 'paid', alreadyProcessed: true };

  try {
    await grantPaidPeriod({
      paymentId: payment.id,
      userId: payment.user_id,
      planId: plan.id,
      planDisplayName: plan.display_name,
      billingCycle: isBillingCycle(payment.billing_cycle) ? payment.billing_cycle : 'monthly',
      amount: payment.amount,
      currency: payment.currency,
      notificationKey: `payment:${payment.id}`,
    });
  } catch (error) {
    // Put it back so the next check (webhook retry or page reload) applies it again
    await db.payment.update({ where: { id: payment.id }, data: { status: 'pending' } }).catch(() => {});
    throw error;
  }
  return { state: 'paid', alreadyProcessed: false };
}

/**
 * Check every SasPay checkout started for an open organisation invoice and
 * apply the first one that is really paid. Safe to run any number of times.
 */
export async function reconcileSaspayInvoice(invoice: OrganizationInvoice): Promise<ReconcileResult> {
  if (invoice.status === 'paid') return { state: 'paid', alreadyProcessed: true };
  if (invoice.status !== 'open') return { state: 'failed', reason: invoice.status };
  let sawError: string | null = null;
  for (const sessionId of invoice.saspay_sessions) {
    const check = await checkSession(sessionId, invoice);
    if (check.state === 'error') sawError = check.reason;
    if (check.state !== 'paid') continue;
    const result = await applyInvoicePaid(invoice.id, {
      reference: check.transactionId,
      amount: invoice.amount,
      currency: invoice.currency,
      paidAt: check.paidAt,
      method: 'saspay',
    });
    if (!result.ok) return { state: 'error', reason: result.reason };
    return { state: 'paid', alreadyProcessed: result.alreadyProcessed };
  }
  return sawError ? { state: 'error', reason: sawError } : { state: 'pending' };
}

/**
 * A webhook says a transaction changed. Its body carries the transaction id,
 * not our checkout session, so re-check the recent pending SasPay payments
 * against SasPay (which links session and transaction).
 * shortcut: checks at most 50 payments from the last 2 days; fine for a few
 * dozen checkouts a day, store the transaction id at checkout if volume grows.
 */
export async function reconcileRecentSaspayPayments(transactionId?: string) {
  const since = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const known = transactionId
    ? await db.payment.findFirst({ where: { provider: 'saspay', transaction_reference: transactionId } })
    : null;
  const payments = known
    ? [known]
    : await db.payment.findMany({
        where: { provider: 'saspay', status: 'pending', created_at: { gte: since } },
        orderBy: { created_at: 'desc' },
        take: 50,
      });
  for (const payment of payments) {
    const result = await reconcileSaspayPayment(payment);
    if (result.state === 'error') console.error(`[billing] SasPay payment ${payment.id} not reconciled: ${result.reason}`);
  }
  if (known) return;

  // Organisation invoices with a checkout started recently
  const invoices = await db.organizationInvoice.findMany({
    where: { status: 'open', updated_at: { gte: since }, NOT: { saspay_sessions: { isEmpty: true } } },
    orderBy: { updated_at: 'desc' },
    take: 20,
  });
  for (const invoice of invoices) {
    const result = await reconcileSaspayInvoice(invoice);
    if (result.state === 'error') console.error(`[billing] SasPay invoice ${invoice.id} not reconciled: ${result.reason}`);
  }
}
