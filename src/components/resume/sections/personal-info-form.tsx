'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PersonalInfo, ResumeData } from '@/types/resume';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PhotoCropDialog } from './photo-crop-dialog';
import { useTranslations } from '@/i18n/provider';

interface PersonalInfoFormProps {
  resumeData: ResumeData;
  setResumeData: React.Dispatch<React.SetStateAction<ResumeData>>;
}

export function PersonalInfoForm({ resumeData, setResumeData }: PersonalInfoFormProps) {
  const { personalInfo } = resumeData;
  const t = useTranslations('app.resumeForms');

  const photoInput = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const shape = personalInfo.photoShape ?? 'circle';

  const update = (field: keyof PersonalInfo, value: string | undefined) => {
    setResumeData((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  };

  const pickPhoto = (file: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error(t('photoInvalid')); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error(t('photoTooLarge')); return; }
    setCropSrc(URL.createObjectURL(file)); // opens the trimming window
  };

  const closeCrop = () => {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  };

  const fields: { key: Exclude<keyof PersonalInfo, 'photo' | 'photoShape'>; label: string; type?: string; required?: boolean; placeholder: string }[] = [
    { key: 'fullName', label: t('fullName'), required: true, placeholder: t('fullNamePlaceholder') },
    { key: 'professionalTitle', label: t('professionalTitle'), placeholder: t('professionalTitlePlaceholder') },
    { key: 'email', label: t('email'), type: 'email', placeholder: 'john@example.com' },
    { key: 'phone', label: t('phone'), type: 'tel', placeholder: '+1 (555) 123-4567' },
    { key: 'location', label: t('location'), placeholder: t('locationPlaceholder') },
    { key: 'website', label: t('website'), type: 'url', placeholder: 'https://johndoe.com' },
    { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/johndoe' },
    { key: 'github', label: 'GitHub', placeholder: 'github.com/johndoe' },
    { key: 'portfolio', label: t('portfolio'), type: 'url', placeholder: 'https://portfolio.johndoe.com' },
  ];

  return (
    <div className="space-y-1">
      <h3 className="font-heading text-lg font-semibold text-foreground">
        {t('personalInfoTitle')}
      </h3>
      <p className="font-body text-sm text-muted-foreground">
        {t('personalInfoDescription')}
      </p>

      <div className="mt-4 flex items-center gap-4">
        <div className={`size-16 shrink-0 overflow-hidden border border-border bg-muted ${shape === 'circle' ? 'rounded-full' : 'rounded-md'}`}>
          {personalInfo.photo && (
            <img src={personalInfo.photo} alt={t('photo')} className="size-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-body text-sm font-medium text-foreground">{t('photo')}</p>
          <p className="font-body text-xs text-muted-foreground">{t('photoHint')}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              ref={photoInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) pickPhoto(file);
              }}
            />
            <Button type="button" variant="outline" size="sm" className="font-body" onClick={() => photoInput.current?.click()}>
              <ImagePlus className="size-4" /> {personalInfo.photo ? t('photoChange') : t('photoAdd')}
            </Button>
            {personalInfo.photo && (
              <Button type="button" variant="ghost" size="sm" className="font-body" onClick={() => update('photo', undefined)}>
                <Trash2 className="size-4" /> {t('photoRemove')}
              </Button>
            )}
          </div>
          {personalInfo.photo && (
            <div className="mt-2 flex items-center gap-2">
              <span className="font-body text-xs text-muted-foreground">{t('photoShape')}</span>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                value={shape}
                onValueChange={(v) => { if (v) update('photoShape', v); }}
                aria-label={t('photoShape')}
              >
                <ToggleGroupItem value="circle" className="font-body text-xs px-3">{t('photoRound')}</ToggleGroupItem>
                <ToggleGroupItem value="square" className="font-body text-xs px-3">{t('photoSquare')}</ToggleGroupItem>
              </ToggleGroup>
            </div>
          )}
        </div>
      </div>

      <PhotoCropDialog
        key={cropSrc ?? 'closed'} // fresh zoom and position for each picture
        src={cropSrc}
        shape={shape}
        onCancel={closeCrop}
        onDone={(photo, newShape) => { update('photo', photo); update('photoShape', newShape); closeCrop(); }}
      />

      <div className="mt-4 grid grid-cols-1 gap-4 @md:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className={field.key === 'fullName' ? '@md:col-span-2' : ''}>
            <Label htmlFor={field.key} className="font-body">
              {field.label}
              {field.required && <span className="ml-1 text-destructive">*</span>}
            </Label>
            <Input
              id={field.key}
              type={field.type || 'text'}
              value={personalInfo[field.key]}
              onChange={(e) => update(field.key, e.target.value)}
              placeholder={field.placeholder}
              className="mt-1.5 font-body"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
