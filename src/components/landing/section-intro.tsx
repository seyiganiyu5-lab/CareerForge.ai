import { cn } from '@/lib/utils';

/**
 * The heading of a landing section: a quiet label, an editorial title and
 * one short paragraph. Replaces the coloured pill badges.
 */
export default function SectionIntro({
  label,
  title,
  description,
  align = 'left',
  className,
}: {
  label?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {label && <p className="text-sm font-medium text-brand font-body">{label}</p>}
      <h2 className="mt-3 font-display text-3xl md:text-[2.75rem] md:leading-[1.08] text-foreground">{title}</h2>
      {description && (
        <p className="mt-4 text-base md:text-lg leading-relaxed text-muted-foreground font-body">{description}</p>
      )}
    </div>
  );
}
