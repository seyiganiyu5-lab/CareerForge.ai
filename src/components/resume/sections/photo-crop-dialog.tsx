'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useTranslations } from '@/i18n/provider';

const VIEW = 288; // crop window size on screen, px
const OUT = 400; // saved photo size, px
const MAX_ZOOM = 4;

interface PhotoCropDialogProps {
  /** Object URL of the picture to trim; null closes the dialog */
  src: string | null;
  shape: 'circle' | 'square';
  onCancel: () => void;
  onDone: (dataUrl: string, shape: 'circle' | 'square') => void;
}

/** Drag to move and zoom with the slider; saves the framed square as a 400px JPEG. */
export function PhotoCropDialog({ src, shape: initialShape, onCancel, onDone }: PhotoCropDialogProps) {
  const t = useTranslations('app.resumeForms');
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [shape, setShape] = useState(initialShape);
  const [pos, setPos] = useState({ x: 0, y: 0 }); // image top-left inside the window

  const base = natural ? VIEW / Math.min(natural.w, natural.h) : 1; // zoom 1 = picture just covers the window
  const w = natural ? natural.w * base * zoom : VIEW;
  const h = natural ? natural.h * base * zoom : VIEW;
  // Keep the window covered: no empty edges
  const clamp = (p: { x: number; y: number }, cw = w, ch = h) => ({
    x: Math.min(0, Math.max(VIEW - cw, p.x)),
    y: Math.min(0, Math.max(VIEW - ch, p.y)),
  });

  const changeZoom = (z: number) => {
    if (!natural) return;
    const nw = natural.w * base * z, nh = natural.h * base * z;
    // Zoom around the centre of the window
    const cx = (VIEW / 2 - pos.x) / w, cy = (VIEW / 2 - pos.y) / h;
    setPos(clamp({ x: VIEW / 2 - cx * nw, y: VIEW / 2 - cy * nh }, nw, nh));
    setZoom(z);
  };

  const save = () => {
    if (!natural || !img.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background
    ctx.fillRect(0, 0, OUT, OUT);
    const scale = base * zoom;
    ctx.drawImage(img.current, -pos.x / scale, -pos.y / scale, VIEW / scale, VIEW / scale, 0, 0, OUT, OUT);
    onDone(canvas.toDataURL('image/jpeg', 0.85), shape);
  };

  return (
    <Dialog open={!!src} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">{t('photoCropTitle')}</DialogTitle>
          <DialogDescription className="font-body">{t('photoCropHint')}</DialogDescription>
        </DialogHeader>

        <div
          role="application"
          aria-label={t('photoCropTitle')}
          tabIndex={0}
          className="relative mx-auto cursor-grab touch-none select-none overflow-hidden rounded-md bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) setPos(clamp({ x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y }));
          }}
          onPointerUp={() => { drag.current = null; }}
          onKeyDown={(e) => {
            const step = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
            if (step) { e.preventDefault(); setPos(clamp({ x: pos.x + step[0], y: pos.y + step[1] })); }
          }}
        >
          {src && (
            <img
              ref={img}
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const { naturalWidth: nw, naturalHeight: nh } = e.currentTarget;
                const b = VIEW / Math.min(nw, nh);
                setNatural({ w: nw, h: nh });
                setPos({ x: (VIEW - nw * b) / 2, y: (VIEW - nh * b) / 2 }); // start centred
              }}
              className="pointer-events-none absolute max-w-none"
              style={{ left: pos.x, top: pos.y, width: w, height: h, visibility: natural ? 'visible' : 'hidden' }}
            />
          )}
          {/* Shows how the photo will look on the CV */}
          <div
            className="pointer-events-none absolute inset-0 border-2 border-white/90"
            style={{ borderRadius: shape === 'circle' ? '50%' : 8, boxShadow: '0 0 0 999px rgba(0,0,0,0.45)' }}
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="font-body text-sm text-muted-foreground">{t('photoZoom')}</span>
          <Slider
            value={[zoom]}
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            onValueChange={([z]) => changeZoom(z)}
            aria-label={t('photoZoom')}
            disabled={!natural}
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="font-body text-sm text-muted-foreground">{t('photoShape')}</span>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={shape}
            onValueChange={(v) => { if (v === 'circle' || v === 'square') setShape(v); }}
            aria-label={t('photoShape')}
          >
            <ToggleGroupItem value="circle" className="font-body text-xs px-3">{t('photoRound')}</ToggleGroupItem>
            <ToggleGroupItem value="square" className="font-body text-xs px-3">{t('photoSquare')}</ToggleGroupItem>
          </ToggleGroup>
        </div>

        <DialogFooter>
          <Button variant="outline" className="font-body" onClick={onCancel}>{t('photoCancel')}</Button>
          <Button className="font-body" onClick={save} disabled={!natural}>{t('photoUse')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
