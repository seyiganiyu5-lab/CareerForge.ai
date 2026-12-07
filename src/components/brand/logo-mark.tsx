import { cn } from '@/lib/utils';

/**
 * The Hassify mark ("Ascent"): two chevrons rising, level by level, drawn flat
 * in the brand ink. App icons (public/brand) put the same drawing on a solid
 * ink tile.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('w-8 h-8 text-brand', className)} role="img" aria-label="Hassify CV">
      <path d="M11 39 L32 18 L53 39" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 54 L32 33 L53 54" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
