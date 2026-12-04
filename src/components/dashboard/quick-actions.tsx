'use client';

import { useTranslations } from '@/i18n/provider';
import { FilePlus, MailPlus, FileSearch, PlusCircle, ArrowRight } from 'lucide-react';
import { ProBadge, useFeatureLocked } from '@/components/billing/pro-badge';

function ActionProBadge({ featureKey }: { featureKey: string }) {
  return useFeatureLocked(featureKey) ? <ProBadge /> : null;
}

const ACTIONS = [
  { key: 'createResume', icon: FilePlus, href: '/resume-builder' },
  { key: 'createCoverLetter', icon: MailPlus, href: '/cover-letters' },
  { key: 'reviewResume', icon: FileSearch, href: '/resume-review', proFeature: 'AI_RESUME_REVIEW' },
  { key: 'trackApplication', icon: PlusCircle, href: '/job-tracker', proFeature: 'JOB_TRACKER' },
] as const;

export default function QuickActions() {
  const t = useTranslations('dashboard.quickActions');

  return (
    <section aria-label={t('title')}>
      <h2 className="text-base font-medium font-heading text-foreground mb-3">
        {t('title')}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 rounded-xl border border-border bg-card divide-y sm:divide-y-0 sm:divide-x divide-border overflow-hidden">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <a
              key={action.key}
              href={action.href}
              className="group flex items-start gap-3 p-5 transition-colors duration-150 hover:bg-secondary/60 focus-visible:outline-none focus-visible:bg-secondary"
            >
              <Icon className="w-[18px] h-[18px] mt-0.5 shrink-0 text-muted-foreground group-hover:text-brand transition-colors" strokeWidth={1.5} />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium font-heading text-foreground flex items-center gap-2">
                  {t(`${action.key}.title`)}
                  {'proFeature' in action && <ActionProBadge featureKey={action.proFeature} />}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 font-body leading-relaxed">
                  {t(`${action.key}.description`)}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-0.5 shrink-0" strokeWidth={1.5} />
            </a>
          );
        })}
      </div>
    </section>
  );
}