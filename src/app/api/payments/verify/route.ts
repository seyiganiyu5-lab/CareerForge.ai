import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/subscription/auth-helpers';
import { db } from '@/lib/db';
import { applySuccessfulPayment, isPaymentsConfigured, paymentMetadata, verifyPayment } from '@/lib/billing/paystack';
import { reconcileSaspayPayment } from '@/lib/billing/saspay';

/**
 * POST /api/payments/verify  { reference }
 * Called by the billing page when the user comes back from SasPay or Paystack checkout.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { reference } = await request.json().catch(() => ({}));
    if (typeof reference !== 'string' || !reference) {
      return NextResponse.json({ success: false, error: 'Transaction reference is required' }, { status: 400 });
    }

    // SasPay: the reference is our own payment id, checked against SasPay
    const saspayPayment = reference.startsWith('sp_')
      ? await db.payment.findUnique({ where: { id: reference } })
      : null;
    if (saspayPayment) {
      if (saspayPayment.user_id !== auth.userId) {
        return NextResponse.json({ success: false, error: 'This payment belongs to another account' }, { status: 403 });
      }
      const result = await reconcileSaspayPayment(saspayPayment);
      if (result.state === 'paid') return NextResponse.json({ success: true, already_processed: result.alreadyProcessed });
      if (result.state === 'pending') return NextResponse.json({ success: false, error: 'payment_pending' }, { status: 202 });
      if (result.state === 'failed') return NextResponse.json({ success: false, error: 'payment_not_completed', status: result.reason }, { status: 400 });
      return NextResponse.json({ success: false, error: result.reason }, { status: 502 });
    }

    if (!isPaymentsConfigured()) {
      return NextResponse.json({ success: false, error: 'Payments are not set up yet' }, { status: 503 });
    }

    const tx = await verifyPayment(reference);
    if (!tx || tx.reference !== reference) {
      return NextResponse.json({ success: false, error: 'Payment not found' }, { status: 404 });
    }
    if (paymentMetadata(tx).user_id !== auth.userId) {
      return NextResponse.json({ success: false, error: 'This payment belongs to another account' }, { status: 403 });
    }
    if (tx.status !== 'success') {
      // abandoned / failed: the customer left or the payment was declined
      return NextResponse.json({ success: false, error: 'payment_not_completed', status: tx.status }, { status: 400 });
    }

    const result = await applySuccessfulPayment(tx);
    if (!result.ok) {
      return NextResponse.json({ success: false, error: result.reason }, { status: 400 });
    }

    return NextResponse.json({ success: true, already_processed: result.alreadyProcessed });
  } catch (error) {
    console.error('Payment verify error:', error);
    return NextResponse.json({ success: false, error: 'Verification failed' }, { status: 500 });
  }
}
