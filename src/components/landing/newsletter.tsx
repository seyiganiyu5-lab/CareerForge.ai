'use client';

import { useTranslations } from '@/i18n/provider';
import NewsletterForm from '@/components/newsletter/newsletter-form';

export default function LandingNewsletter() {
  const t = useTranslations('cta');

  return (
    <section className="border-t border-border py-16 md:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="font-display text-2xl md:text-3xl text-foreground">{t('newsletterTitle')}</h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground font-body">{t('newsletterDescription')}</p>
        </div>
        <NewsletterForm source="landing" variant="hero" />
      </div>
    </section>
  );
}
