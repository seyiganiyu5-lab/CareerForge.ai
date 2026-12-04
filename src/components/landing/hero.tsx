'use client';

import { useTranslations } from '@/i18n/provider';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** A CV as it comes out of Hassify, with its ATS score: the one thing the hero shows */
function CvPreview() {
  const t = useTranslations('hero.dashboard');
  return (
    <div className="relative mx-auto w-full max-w-[520px] lg:mx-0" aria-hidden="true">
      <div className="rounded-[6px] bg-white text-[#1a1712] shadow-[0_1px_2px_rgba(40,30,20,0.06),0_24px_48px_-12px_rgba(40,30,20,0.18)] px-8 py-9 sm:px-10">
        <p className="text-[22px] font-semibold leading-tight tracking-[-0.01em]">Amara Okafor</p>
        <p className="mt-1 text-[13px] text-[#5e554a]">Graduate trainee, finance · Lagos · amara.okafor@mail.com</p>
        <div className="my-5 h-px bg-[#e8e1d6]" />
        <p className="text-[12px] font-semibold">Experience</p>
        <div className="mt-2 flex items-baseline justify-between gap-4 text-[13px]">
          <span className="font-medium">Finance intern, Access Bank</span>
          <span className="shrink-0 text-[#7b7266] tabular-nums">Jun – Dec 2025</span>
        </div>
        <ul className="mt-1.5 space-y-1 text-[12.5px] leading-[1.5] text-[#3d362e]">
          <li>Reconciled 1,200+ monthly transactions with zero audit findings</li>
          <li>Cut month-end reporting time from 5 days to 3 with a shared tracker</li>
        </ul>
        <div className="mt-4 flex items-baseline justify-between gap-4 text-[13px]">
          <span className="font-medium">Treasurer, Accounting Students&apos; Association</span>
          <span className="shrink-0 text-[#7b7266] tabular-nums">2023 – 2024</span>
        </div>
        <p className="mt-5 text-[12px] font-semibold">Education</p>
        <div className="mt-2 flex items-baseline justify-between gap-4 text-[13px]">
          <span>BSc Accounting, University of Lagos</span>
          <span className="shrink-0 text-[#7b7266]">Second class upper</span>
        </div>
        <p className="mt-5 text-[12px] font-semibold">Skills</p>
        <p className="mt-1.5 text-[12.5px] text-[#3d362e]">Excel · IFRS · Financial reporting · Sage 50 · French (B2)</p>
      </div>

      {/* The check that matters next to the document it checks */}
      <div className="relative mt-4 ml-auto w-48 rounded-xl border border-border bg-card p-4 shadow-[0_12px_32px_-8px_rgba(40,30,20,0.18)] sm:absolute sm:mt-0 sm:-bottom-10 sm:-right-8">
        <p className="text-xs text-muted-foreground font-body">{t('atsScore')}</p>
        <p className="mt-1 font-mono text-4xl font-medium tabular-nums text-foreground">86</p>
        <div className="mt-3 h-1 rounded-full bg-secondary">
          <div className="h-1 w-[86%] rounded-full bg-brand" />
        </div>
        <p className="mt-2 text-xs text-muted-foreground font-body">{t('vsFirstDraft')}</p>
      </div>
    </div>
  );
}

export default function Hero() {
  const t = useTranslations('hero');

  return (
    <section id="home" className="relative pt-28 pb-24 md:pt-36 md:pb-32">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1fr_1.05fr] gap-14 lg:gap-16 items-center">
        <div className="opacity-0 animate-[slideUp_0.5s_cubic-bezier(0.22,1,0.36,1)_forwards]">
          <h1 className="font-display text-[2.5rem] leading-[1.05] sm:text-5xl lg:text-[4rem] lg:leading-[1.03] text-foreground">
            {t('title')}
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground font-body">
            {t('description')}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" className="h-12 gap-2 rounded-[10px] bg-brand px-5 text-base font-medium text-white hover:bg-brand/90 font-body" asChild>
              <Link href="/signup">
                {t('primaryCta')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 rounded-[10px] bg-card px-5 text-base font-medium font-body" asChild>
              <a href="#templates">{t('secondaryCta')}</a>
            </Button>
          </div>
        </div>
        <CvPreview />
      </div>
    </section>
  );
}
