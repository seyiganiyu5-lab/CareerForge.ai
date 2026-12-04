'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from '@/i18n/provider';
import { Button } from '@/components/ui/button';

export default function CTA() {
  const t = useTranslations('cta');

  return (
    <section className="border-t border-border bg-card py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <h2 className="font-display text-3xl md:text-5xl md:leading-[1.05] text-foreground max-w-2xl">{t('title')}</h2>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground font-body">{t('description')}</p>
        </div>
        <div className="flex flex-col items-start gap-3 lg:items-end">
          <Button size="lg" className="h-12 gap-2 rounded-[10px] bg-brand px-5 text-base font-medium text-white hover:bg-brand/90 font-body" asChild>
            <Link href="/signup">
              {t('button')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <p className="text-sm text-muted-foreground font-body">{t('note')}</p>
        </div>
      </div>
    </section>
  );
}
