'use client';

import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import { useTranslations } from '@/i18n/provider';
import { Button } from '@/components/ui/button';
import SectionIntro from './section-intro';

const checklistKeys = [
  'aiResumeWriting',
  'aiCoverLetterGen',
  'resumeRewriting',
  'atsOptimization',
  'keywordSuggestions',
  'grammarImprovements',
  'resumeScoring',
] as const;

/** What the AI actually does: one weak CV line, rewritten */
function RewriteExample() {
  const t = useTranslations('aiFeatures.visual');
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="p-6">
        <p className="text-sm text-muted-foreground font-body">{t('before')}</p>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground line-through decoration-muted-foreground/40 font-body">{t('beforeText')}</p>
      </div>
      <div className="border-t border-border p-6">
        <p className="text-sm text-brand font-medium font-body">{t('after')}</p>
        <p className="mt-2 text-lg leading-relaxed text-foreground font-body">{t('afterText')}</p>
        <p className="mt-4 text-sm text-muted-foreground font-body">{t('note')}</p>
      </div>
    </div>
  );
}

export default function AiFeatures() {
  const t = useTranslations('aiFeatures');

  return (
    <section id="ai-features" className="py-20 md:py-28 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-14 lg:grid-cols-2 lg:gap-20 items-center">
        <div>
          <SectionIntro label={t('badge')} title={t('title')} description={t('description')} />
          <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {checklistKeys.map((key) => (
              <li key={key} className="flex items-center gap-2.5 text-base text-foreground font-body">
                <Check className="h-4 w-4 shrink-0 text-brand" strokeWidth={2} />
                {t(`checklist.${key}`)}
              </li>
            ))}
          </ul>
          <Button size="lg" variant="outline" className="mt-10 h-11 gap-2 rounded-[10px] bg-card font-body" asChild>
            <Link href="/signup">
              {t('cta')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <RewriteExample />
      </div>
    </section>
  );
}
