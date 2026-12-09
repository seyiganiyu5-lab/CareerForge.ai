'use client';

import { useRef } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { PersonalInfo, ResumeData } from '@/types/resume';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTranslations } from '@/i18n/provider';

interface PersonalInfoFormProps {
  resumeData: ResumeData;
  setResumeData: React.Dispatch<React.SetStateAction<ResumeData>>;
}

export function PersonalInfoForm({ resumeData, setResumeData }: PersonalInfoFormProps) {
  const { personalInfo } = resumeData;
  const t = useTranslations('app.resumeForms');

  const photoInput = useRef<HTMLInputElement>(null);

  const update = (field: keyof PersonalInfo, value: string | undefined) => {
    setResumeData((prev) => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value },
    }));
  };

  const pickPhoto = async (file: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast.error(t('photoInvalid')); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error(t('photoTooLarge')); return; }
    const photo = await squarePhoto(file).catch(() => null);
    if (photo) update('photo', photo);
    else toast.error(t('photoInvalid'));
  };

  const fields: { key: Exclude<keyof PersonalInfo, 'photo'>; label: string; type?: string; required?: boolean; placeholder: string }[] = [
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
        <div className="size-16 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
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
                if (file) void pickPhoto(file);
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
        </div>
      </div>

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
/** Centre-crops the picture to a square and shrinks it to 400px JPEG, so it stays small in the saved CV. */
async function squarePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(400, side);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
