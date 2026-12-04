'use client';

import { useTranslations } from '@/i18n/provider';
import { FileCheck2, PenLine, Layers, Languages } from 'lucide-react';
import SectionIntro from './section-intro';

const highlights = [
  { key: 'atsStandard', icon: FileCheck2 },
  { key: 'aiPowered', icon: PenLine },
  { key: 'allInOne', icon: Layers },
  { key: 'global', icon: Languages },
] as const;

export default function HowItWorks() {
  const t = useTranslations('about');

  return (
    <section id="about" className="py-20 md:py-28 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <SectionIntro label={t('badge')} title={t('title')} description={t('description')} />
          <div className="space-y-8 lg:pt-10">
            {(['mission', 'vision'] as const).map((k) => (
              <div key={k}>
                <h3 className="text-base font-medium text-foreground font-heading">{t(`${k}.title`)}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground font-body">{t(`${k}.description`)}</p>
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-16 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map(({ key, icon: Icon }) => (
            <li key={key} className="bg-card p-6">
              <Icon className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.5} />
              <h4 className="mt-4 text-sm font-medium text-foreground font-heading">{t(`highlights.${key}.title`)}</h4>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground font-body">{t(`highlights.${key}.description`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
