import type { CSSProperties, ReactNode } from 'react';

/** Only our own resized uploads are shown, never a link to an outside image */
export function resumePhoto(photo: string | undefined): string | null {
  return photo && /^data:image\/(jpeg|png|webp);base64,/.test(photo) ? photo : null;
}

interface PhotoHeaderProps {
  photo?: string;
  shape?: 'circle' | 'square';
  /** Where the photo goes: above a centred header, or beside a left/right-aligned one */
  align: 'left' | 'center' | 'right';
  /** Force the photo to the left (e.g. when contact details already sit on the right) */
  photoSide?: 'left' | 'right';
  style?: CSSProperties;
  size?: number;
  borderColor?: string;
  children: ReactNode;
}

/**
 * A template's header with an optional photo. Without a photo it renders the
 * header exactly as before, so layouts don't change for people who don't add one.
 */
export function PhotoHeader({ photo, shape = 'circle', align, photoSide, style, size = 88, borderColor = '#e5e7eb', children }: PhotoHeaderProps) {
  const src = resumePhoto(photo);
  if (!src) return <div style={style}>{children}</div>;

  const img = (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: shape === 'square' ? Math.round(size * 0.08) : '50%',
        objectFit: 'cover',
        flexShrink: 0,
        border: `1px solid ${borderColor}`,
        display: 'block',
      }}
    />
  );

  if (align === 'center' && !photoSide) {
    return (
      <div style={style}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>{img}</div>
        {children}
      </div>
    );
  }

  const side = photoSide ?? (align === 'right' ? 'left' : 'right');
  return (
    <div style={{ ...style, display: 'flex', alignItems: 'center', gap: 20 }}>
      {side === 'left' && img}
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      {side === 'right' && img}
    </div>
  );
}
