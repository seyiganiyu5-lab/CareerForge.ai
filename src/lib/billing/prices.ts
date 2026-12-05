import type { Currency } from './currency';

export const BILLING_CYCLES = ['weekly', 'monthly', 'yearly'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export function isBillingCycle(value: unknown): value is BillingCycle {
  return typeof value === 'string' && (BILLING_CYCLES as readonly string[]).includes(value);
}

interface PricedPlan {
  name: string;
  currency: string;
  price_monthly: number;
  price_yearly: number;
  price_weekly: number;
  prices?: { currency: string; price_monthly: number; price_yearly: number; price_weekly: number }[];
}

/**
 * With SasPay the customer pays the payment fee: the price grows by
 * SASPAY_FEE_PERCENT (so after SasPay deducts its fee we still get the base
 * price) and is rounded up to a whole unit, e.g. $7.99 at 3.5% → $9.
 */
export function withFees(subunit: number): number {
  const pct = Math.min(Math.max(Number(process.env.SASPAY_FEE_PERCENT) || 0, 0), 50);
  return Math.ceil(Math.round(subunit / (1 - pct / 100)) / 100) * 100;
}

/**
 * A plan's price in a currency, in the currency's subunit (x100), or null when
 * the plan has no price in that currency (or can't be bought online).
 * This is both the price shown and the amount charged.
 */
export function priceFor(plan: PricedPlan, currency: Currency, cycle: BillingCycle): number | null {
  if (plan.name === 'free') return null;
  const row = plan.prices?.find((p) => p.currency === currency)
    ?? (plan.currency === currency ? plan : undefined);
  if (!row) return null;
  const price = cycle === 'yearly' ? row.price_yearly : cycle === 'weekly' ? row.price_weekly : row.price_monthly;
  if (price <= 0) return null;
  // Same check as isSaspayConfigured (not imported: it would make an import cycle)
  return process.env.SASPAY_API_KEY ? withFees(price) : price;
}
