'use client';

import { useTranslations } from '@/i18n/provider';

// Facts about the product anyone can check, not performance claims
const statKeys = ['templates', 'suggestions', 'optimization', 'access'] as const;

export default function Statistics() {
  const t = useTranslations('statistics');

  return (
    <section className="border-y border-border bg-card">
      <dl className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4">
        {statKeys.map((key, i) => (
          <div key={key} className={`px-4 sm:px-6 lg:px-8 py-10 ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'md:border-l' : ''} ${i >= 2 ? 'border-t md:border-t-0' : ''} border-border`}>
            <dt className="text-sm text-muted-foreground font-body">{t(`items.${key}.label`)}</dt>
            <dd className="mt-2 font-display text-4xl md:text-5xl text-foreground">{t(`items.${key}.value`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
