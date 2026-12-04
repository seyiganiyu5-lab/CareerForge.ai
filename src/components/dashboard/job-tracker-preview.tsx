'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from '@/i18n/provider';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProBadge, useFeatureLocked } from '@/components/billing/pro-badge';

interface JobStats {
  total: number;
  applied: number;
  offersReceived: number;
  accepted: number;
  rejected: number;
  byStatus?: Record<string, number>;
}

const EMPTY_STATS: JobStats = { total: 0, applied: 0, offersReceived: 0, accepted: 0, rejected: 0 };

// The dot carries the status meaning; everything else stays neutral
const STAT_STYLES = [
  { key: 'applied', dot: 'bg-muted-foreground/60' },
  { key: 'interview', dot: 'bg-amber-600 dark:bg-amber-400' },
  { key: 'offer', dot: 'bg-emerald' },
  { key: 'rejected', dot: 'bg-destructive' },
] as const;

function statValue(key: (typeof STAT_STYLES)[number]['key'], stats: JobStats): number {
  switch (key) {
    case 'applied': return stats.applied;
    case 'interview': return (stats.byStatus?.interview ?? 0) + (stats.byStatus?.final_interview ?? 0);
    case 'offer': return stats.offersReceived + stats.accepted;
    case 'rejected': return stats.rejected;
  }
}

export default function JobTrackerPreview() {
  const t = useTranslations('dashboard.jobTracker');
  const tu = useTranslations('app.jobTrackerUi');
  const [stats, setStats] = useState<JobStats | null>(null);
  const locked = useFeatureLocked('JOB_TRACKER');

  useEffect(() => {
    if (locked) return;
    fetch('/api/job-tracker/stats', { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.success) setStats(data.stats);
      })
      .catch(() => {});
  }, [locked]);
  // The tracker is Pro-only: on Free show empty numbers instead of loading forever
  const shown = locked ? EMPTY_STATS : stats;

  return (
    <section aria-label={t('title')}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-medium font-heading text-foreground">
            {t('title')}
          </h2>
          {locked && <ProBadge />}
        </div>
        <Link
          href="/job-tracker"
          className="text-xs font-medium text-brand hover:text-brand/80 font-body transition-colors inline-flex items-center gap-1 group"
        >
          {t('viewAll')}
          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
      <div
        className="rounded-xl border border-border bg-card overflow-hidden"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border">
          {STAT_STYLES.map((stat) => (
            <div key={stat.key} className="bg-card p-5">
              <p className="flex items-center gap-2 text-sm text-muted-foreground font-body">
                <span className={cn('w-2 h-2 rounded-full shrink-0', stat.dot)} />
                {t(stat.key)}
              </p>
              <p className="mt-2 text-3xl font-medium font-mono tabular-nums text-foreground">
                {shown ? statValue(stat.key, shown) : <span className="inline-block w-6 h-7 rounded bg-muted animate-pulse align-middle" />}
              </p>
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-border flex items-center justify-between">
          <p className="text-xs text-muted-foreground font-body">
            {t('totalApplications')}: <span className="font-medium text-foreground">{shown ? shown.total : '–'}</span>
          </p>
          <Link
            href="/job-tracker"
            className="text-xs font-medium text-brand hover:text-brand/80 font-body transition-colors inline-flex items-center gap-1 group"
          >
            {tu('openTracker')}
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
