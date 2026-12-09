'use client';

import { useEffect, useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { useTranslations } from '@/i18n/provider';
import { ArrowRight } from 'lucide-react';
import { CycleToggle, PlanFeatureList, PlanIcon, PlanPrice, usePlanText, yearlySaving, type PlanCardPlan } from '@/components/billing/plan-card-parts';
import type { BillingCycle } from '@/lib/billing/prices';
import Link from 'next/link';
import { organizationsEnabled } from '@/lib/enterprise/enabled';
import { Button } from '@/components/ui/button';

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
};

export default function Pricing() {
  const t = useTranslations('pricing');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  // The same plans, prices and limits as the Billing page, straight from the
  // database (no hard-coded copies that can drift or show another currency)
  const [plans, setPlans] = useState<PlanCardPlan[] | null>(null);
  const [failed, setFailed] = useState(false);
  const planText = usePlanText();
  useEffect(() => {
    fetch('/api/billing/plans')
      .then(r => r.json())
      .then(data => (Array.isArray(data?.plans) && data.plans.length ? setPlans(data.plans) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);
  const yearlySavingPct = yearlySaving(plans?.find(p => p.name === 'pro'));
  const ctaKey = (name: string) => (['free', 'pro', 'enterprise'].includes(name) ? name : 'pro');

  return (
    <section id="pricing" className="py-20 md:py-28 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
<p className="text-sm font-medium text-brand font-body">
            {t('badge')}
          </p>
          <h2 className="font-display text-3xl md:text-[2.75rem] md:leading-[1.08] text-foreground mt-3">
            {t('title')}
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mt-4 font-body">
            {t('description')}
          </p>

          <div className="mt-8">
            <CycleToggle value={cycle} onChange={setCycle} savingPct={yearlySavingPct} />
          </div>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto"
        >
          {!plans && !failed && [0, 1, 2].map(i => (
            <div key={i} className="rounded-2xl border border-border bg-card p-6 md:p-8 space-y-4" aria-hidden="true">
              <div className="h-6 w-24 rounded bg-muted animate-pulse" />
              <div className="h-10 w-40 rounded bg-muted animate-pulse" />
              {[0, 1, 2, 3, 4].map(j => <div key={j} className="h-4 w-full rounded bg-muted animate-pulse" />)}
            </div>
          ))}
          {failed && (
            <p className="md:col-span-2 lg:col-span-3 text-center text-sm text-muted-foreground font-body">{t('unavailable')}</p>
          )}
          {plans?.map((plan) => {
            const name = plan.name.toLowerCase();
            const isPro = name === 'pro';
            const isEnterprise = plan.price_monthly <= 0 && name !== 'free';
            const soon = isEnterprise && !organizationsEnabled();

            return (
              <motion.div
                key={plan.id}
                variants={cardVariants}
                className={`relative rounded-2xl border bg-card p-6 md:p-8 flex flex-col ${
                  isPro
                    ? 'border-brand shadow-sm lg:scale-105'
                    : 'border-border'
                }`}
              >
                {isPro && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand text-white text-xs font-medium px-3 py-1 rounded-full font-body">
                    {t('plans.pro.popular')}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <PlanIcon name={plan.name} />
                  <h3 className="font-heading font-semibold text-xl text-foreground">{planText.name(plan)}</h3>
                  {soon && <span className="text-xs text-muted-foreground border border-border rounded-full px-2 py-0.5 font-body">{t('plans.enterprise.comingSoon')}</span>}
                </div>
                <p className="text-muted-foreground text-sm mt-1 font-body">{planText.description(plan)}</p>

                <PlanPrice plan={plan} cycle={cycle} />

                <div className="border-t border-border my-6" />

                <PlanFeatureList features={plan.features} />

                <div className="mt-auto pt-6">
                  {soon ? (
                    <Button variant="outline" className="w-full font-body rounded-xl" disabled>
                      {t('plans.enterprise.comingSoon')}
                    </Button>
                  ) : (
                  <Button
                    variant={isPro ? 'default' : 'outline'}
                    className={`w-full font-body rounded-xl ${
                      isPro
                        ? 'bg-brand text-white hover:bg-brand/90'
                        : ''
                    }`}
                    asChild
                  >
                    <Link href={isEnterprise ? '/enterprise#contact' : '/signup'}>
                      {t(`plans.${ctaKey(name)}.cta`)}
                      {!isEnterprise && <ArrowRight className="w-4 h-4 ml-2" />}
                    </Link>
                  </Button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}