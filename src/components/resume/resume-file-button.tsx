'use client';

import { useRef, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/i18n/provider';

const ERRORS = ['too_large', 'unsupported_type', 'no_text', 'unreadable', 'rate_limited'];

/**
 * "Upload from your computer": reads a PDF, Word (.docx) or .txt resume on the
 * server and hands back its text, so the user can check it before analysing.
 */
export function ResumeFileButton({ onText }: { onText: (text: string) => void }) {
  const t = useTranslations('app.resumeFile');
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);

  const read = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) { toast.error(t('errors.too_large')); return; }
    setReading(true);
    const body = new FormData();
    body.append('file', file);
    const res = await fetch('/api/resume-file', { method: 'POST', body, credentials: 'include' }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setReading(false);
    if (data?.success) {
      onText(data.text);
      toast.success(t('loaded'));
    } else {
      toast.error(t(`errors.${ERRORS.includes(data?.error) ? data.error : 'failed'}`));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ''; // picking the same file again still triggers a read
          if (file) void read(file);
        }}
      />
      <Button type="button" variant="outline" size="sm" className="font-body" disabled={reading} onClick={() => input.current?.click()}>
        {reading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        {reading ? t('reading') : t('upload')}
      </Button>
      <span className="text-xs text-muted-foreground font-body">{t('hint')}</span>
    </div>
  );
}
