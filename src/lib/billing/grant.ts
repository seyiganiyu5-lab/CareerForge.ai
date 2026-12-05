import { db } from '@/lib/db';
import { upgradeSubscription } from '@/lib/subscription/service';
import { createNotification } from '@/lib/notifications';
import type { BillingCycle } from './prices';

/**
 * After a verified payment has been recorded: add the paid period, link the
 * payment to the subscription, reset the period's allowances and tell the user.
 * Throws if the subscription could not be updated, so the caller can undo its
 * record and let the next check try again.
 */
export async function grantPaidPeriod(input: {
  paymentId: string;
  userId: string;
  planId: string;
  planDisplayName: string;
  billingCycle: BillingCycle;
  amount: number; // subunit (x100)
  currency: string;
  notificationKey: string;
}) {
  const subscription = await upgradeSubscription(input.userId, input.planId, input.billingCycle);
  await db.payment.update({ where: { id: input.paymentId }, data: { subscription_id: subscription.id } });

  // Fresh AI and export allowances for the new paid period
  await db.userUsage.upsert({
    where: { user_id: input.userId },
    create: { user_id: input.userId },
    update: { ai_requests: 0, resume_reviews: 0, exports_count: 0, ats_checks: 0 },
  });

  await createNotification(input.userId, {
    type: 'payment_success',
    key: input.notificationKey,
    data: {
      plan: input.planDisplayName,
      amount: input.amount,
      currency: input.currency,
      until: subscription.current_period_end?.toISOString() ?? null,
    },
    link: '/billing',
  }).catch((err) => console.error('Payment notification failed:', err));

  return subscription;
}
