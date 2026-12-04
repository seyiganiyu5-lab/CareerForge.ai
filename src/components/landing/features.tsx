'use client';

import { useTranslations } from '@/i18n/provider';
import SectionIntro from './section-intro';

const featureItems = ['aiResumeBuilder', 'aiCoverLetter', 'atsOptimization', 'resumeTemplates', 'aiResumeReview', 'jobTracker'] as const;

/** What Hassify does, as a numbered list rather than a grid of identical cards */
export default function Features() {
  const t = useTranslations('features');

  return (
    <section id="features" className="py-20 md:py-28 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionIntro label={t('badge')} title={t('title')} description={t('description')} />
        <ol className="mt-14 grid gap-x-16 md:grid-cols-2">
          {featureItems.map((key, i) => (
            <li key={key} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-border py-7">
              <span className="pt-0.5 font-mono text-sm tabular-nums text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="text-lg font-medium text-foreground font-heading">{t(`items.${key}.title`)}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground font-body">{t(`items.${key}.description`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
