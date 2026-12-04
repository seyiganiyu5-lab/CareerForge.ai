'use client';

import { lazy, Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from '@/i18n/provider';
import { getTemplateMeta } from '@/lib/templates/registry';
import { createDefaultCustomization } from '@/lib/templates/defaults';
import { THUMBNAIL_RESUME_DATA } from '@/lib/templates/sample-data';
import type { TemplateId } from '@/types/template';
import SectionIntro from './section-intro';

// The real templates, filled with sample data, not drawings of them
const TemplateEngine = lazy(() => import('@/components/resume/template-engine').then((m) => ({ default: m.TemplateEngine })));

const SHOWN: TemplateId[] = ['ats-classic', 'graduate', 'professional-blue', 'modern-minimal', 'executive', 'tech-professional'];
const PAGE_WIDTH = 794;
const SCALE = 0.42;

export default function Templates() {
  const t = useTranslations('templates');

  return (
    <section id="templates" className="py-20 md:py-28 border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionIntro label={t('badge')} title={t('title')} description={t('description')} />
        <ul className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {SHOWN.map((id) => (
            <li key={id}>
              <Link href={`/resume-builder?template=${id}`} className="group block focus-visible:outline-none">
                <div className="relative h-[300px] overflow-hidden rounded-[6px] bg-white shadow-[0_1px_2px_rgba(40,30,20,0.06),0_12px_28px_-12px_rgba(40,30,20,0.18)] ring-1 ring-border transition-shadow duration-150 group-hover:ring-brand/40 group-focus-visible:ring-2 group-focus-visible:ring-brand">
                  <div aria-hidden="true" style={{ width: PAGE_WIDTH, transform: `scale(${SCALE})`, transformOrigin: 'top left', pointerEvents: 'none' }}>
                    <Suspense fallback={<div style={{ width: PAGE_WIDTH, height: 1123 }} className="bg-white" />}>
                      <TemplateEngine data={THUMBNAIL_RESUME_DATA} templateId={id} customization={createDefaultCustomization(id)} />
                    </Suspense>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <h3 className="text-base font-medium text-foreground font-heading">{getTemplateMeta(id).name}</h3>
                  <span className="inline-flex items-center gap-1 text-sm text-muted-foreground group-hover:text-brand transition-colors font-body">
                    {t('viewAll')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
