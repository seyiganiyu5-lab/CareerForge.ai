'use client';

import { lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { isTemplateFree } from '@/lib/templates/registry';
import { createDefaultCustomization } from '@/lib/templates/defaults';
import { THUMBNAIL_RESUME_DATA } from '@/lib/templates/sample-data';
import type { TemplateId } from '@/types/template';
import { FadeInUp, FadeIn, StaggerItem } from '@/lib/motion';
import {
  FileText, Lock, Eye, ArrowRight, Building2,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/context';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslations } from '@/i18n/provider';

// ---------------------------------------------------------------------------
// Template Data
// ---------------------------------------------------------------------------

interface TemplateCard {
  id: TemplateId;
  i18nKey: string;
  name: string;
  description: string;
}

const TEMPLATES: TemplateCard[] = [
  {
    id: 'modern-minimal',
    i18nKey: 'modern',
    name: 'Modern',
    description: 'Clean, contemporary design with bold headings and generous whitespace.',
  },
  {
    id: 'professional-blue',
    i18nKey: 'professional',
    name: 'Professional',
    description: 'Traditional, ATS-friendly layout trusted by recruiters worldwide.',
  },
  {
    id: 'executive',
    i18nKey: 'executive',
    name: 'Executive',
    description: 'Sophisticated design for senior leaders and C-suite professionals.',
  },
  {
    id: 'chronological',
    i18nKey: 'minimal',
    name: 'Minimal',
    description: 'Sleek, stripped-back layout that lets your experience speak.',
  },
  {
    id: 'tech-professional',
    i18nKey: 'creative',
    name: 'Creative',
    description: 'Eye-catching layout with a modern edge for creative industries.',
  },
  {
    id: 'ats-classic',
    i18nKey: 'atsFriendly',
    name: 'ATS-Friendly',
    description: 'Optimized for applicant tracking systems with maximum keyword visibility.',
  },
];

// ---------------------------------------------------------------------------
// Template Preview — the real template, rendered small
// ---------------------------------------------------------------------------

const TemplateEngine = lazy(() => import('@/components/resume/template-engine').then((m) => ({ default: m.TemplateEngine })));

function TemplatePreview({ template }: { template: TemplateCard }) {
  return (
    <div className="relative h-[300px] overflow-hidden bg-white border-b border-border">
      <div aria-hidden="true" style={{ width: 794, transform: 'scale(0.42)', transformOrigin: 'top left', pointerEvents: 'none' }}>
        <Suspense fallback={<div style={{ width: 794, height: 1123 }} className="bg-white" />}>
          <TemplateEngine data={THUMBNAIL_RESUME_DATA} templateId={template.id} customization={createDefaultCustomization(template.id)} />
        </Suspense>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function TemplatesPage() {
  const router = useRouter();
  const t = useTranslations('app.templatesPage');
  const tc = useTranslations('app.common');
  const { user } = useAuth();

  // Templates the member's organisation recommends come first
  const recommended = user?.organization?.recommended_templates ?? [];
  const rank = (id: string) => (recommended.includes(id) ? recommended.indexOf(id) : recommended.length);
  const templates = [...TEMPLATES].sort((a, b) => rank(a.id) - rank(b.id));

  const handleUseTemplate = (templateId: string) => {
    router.push(`/resume-builder?template=${templateId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeInUp duration={0.4}>
        <h1 className="text-2xl font-display text-foreground">
          {t('title')}
        </h1>
        <p className="text-muted-foreground mt-1.5 font-body text-sm">
          {t('subtitle')}
        </p>
      </FadeInUp>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template, idx) => (
          <StaggerItem
            key={template.name}
            delay={0.08 * idx}
            duration={0.35}
          >
            <Card className="group overflow-hidden hover:border-foreground/20 transition-colors duration-150 h-full flex flex-col">
              <CardContent className="p-0 flex flex-col h-full">
                {/* Preview */}
                <div className="relative">
                  <TemplatePreview template={template} />

                </div>

                {/* Info */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <h3 className="font-medium font-heading text-sm">
                      {t(`${template.i18nKey}Name`)}
                    </h3>
                    <span className="ml-auto text-xs text-muted-foreground font-body inline-flex items-center gap-1">
                      {!isTemplateFree(template.id) && <Lock className="w-3 h-3" strokeWidth={1.75} />}
                      {isTemplateFree(template.id) ? t('free') : tc('pro')}
                    </span>
                  </div>

                  {recommended.includes(template.id) && user?.organization && (
                    <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-brand font-body">
                      <Building2 className="w-3 h-3 shrink-0" /> {t('recommendedBy', { organization: user.organization.name })}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground font-body leading-relaxed mb-3 flex-1">
                    {t(`${template.i18nKey}Desc`)}
                  </p>

                  <Button
                    onClick={() => handleUseTemplate(template.id)}
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 font-body text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {t('useTemplate')}
                    <ArrowRight className="w-3 h-3 ml-auto" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </StaggerItem>
        ))}
      </div>

      {/* Bottom note */}
      <FadeIn delay={0.5} duration={0.4} className="text-center">
        <p className="text-xs text-muted-foreground font-body">
          <FileText className="w-3 h-3 inline mr-1" />
          {t('customizableNote')}
        </p>
      </FadeIn>
    </div>
  );
}