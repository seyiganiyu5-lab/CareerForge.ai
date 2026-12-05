import { NextRequest, NextResponse } from 'next/server';
import { isValidSaspaySignature, reconcileRecentSaspayPayments } from '@/lib/billing/saspay';

/**
 * POST /api/billing/saspay/webhook
 * Set up in the SasPay dashboard (Webhooks): URL https://<your site>/api/billing/saspay/webhook,
 * events transaction.success, transaction.failed, transaction.cancelled. Copy the
 * signing secret shown once into SASPAY_WEBHOOK_SECRET.
 *
 * The webhook body is never trusted for the outcome: it only triggers a fresh
 * check with SasPay, which gives the plan once the payment verifies as SUCCESS.
 */
const HANDLED = new Set(['transaction.success', 'transaction.failed', 'transaction.cancelled']);

export async function POST(request: NextRequest) {
  const secret = process.env.SASPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[billing] SasPay webhook received but SASPAY_WEBHOOK_SECRET is not set');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }

  // Signature is over the raw body, so read it before parsing
  const raw = await request.text();
  const valid = isValidSaspaySignature(
    raw,
    request.headers.get('x-webhook-signature'),
    request.headers.get('x-webhook-timestamp'),
    secret,
  );
  if (!valid) return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });

  let body: { event?: string; data?: { id?: unknown } };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  if (!body.event || !HANDLED.has(body.event)) {
    // webhook.test and events we don't use
    return NextResponse.json({ received: true });
  }

  try {
    await reconcileRecentSaspayPayments(typeof body.data?.id === 'string' ? body.data.id : undefined);
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('SasPay webhook error:', error);
    // A 5xx makes SasPay deliver it again later
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
