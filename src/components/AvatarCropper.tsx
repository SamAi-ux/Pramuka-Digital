import { Check, Move, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { PointerEvent, useEffect, useRef, useState } from 'react';

interface AvatarCropperProps {
  imageSrc: string;
  onSave: (croppedDataUrl: string) => void;
  onCancel: () => void;
}

const CROP_VIEWPORT_PX = 240;
const OUTPUT_SIZE_PX = 256;

export function AvatarCropper({ imageSrc, onSave, onCancel }: AvatarCropperProps) {
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [loadError, setLoadError] = useState('');

  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setNaturalSize(null);
    setLoadError('');
    setZoom(1);
    setOffset({ x: 0, y: 0 });

    const img = new Image();
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      setNaturalSize({
        w: img.naturalWidth || CROP_VIEWPORT_PX,
        h: img.naturalHeight || CROP_VIEWPORT_PX,
      });
    };
    img.onerror = () => {
      if (!active) return;
      setLoadError('Gagal memuat gambar. Pilih file foto lain berformat JPG, PNG, atau WebP.');
    };
    img.src = imageSrc;

    return () => {
      active = false;
    };
  }, [imageSrc]);

  const baseScale = naturalSize
    ? Math.max(CROP_VIEWPORT_PX / naturalSize.w, CROP_VIEWPORT_PX / naturalSize.h)
    : 1;
  const totalScale = baseScale * zoom;
  const dispW = naturalSize ? naturalSize.w * totalScale : CROP_VIEWPORT_PX;
  const dispH = naturalSize ? naturalSize.h * totalScale : CROP_VIEWPORT_PX;

  const clampOffset = (nextX: number, nextY: number, scaleValue: number) => {
    if (!naturalSize) return { x: 0, y: 0 };
    const w = naturalSize.w * baseScale * scaleValue;
    const h = naturalSize.h * baseScale * scaleValue;
    const maxX = Math.max(0, (w - CROP_VIEWPORT_PX) / 2);
    const maxY = Math.max(0, (h - CROP_VIEWPORT_PX) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleResetView = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startOffsetX + dx,
        dragStartRef.current.startOffsetY + dy,
        zoom
      )
    );
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleSaveCropped = () => {
    const img = imgRef.current;
    if (!img || !naturalSize) return;

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE_PX;
    canvas.height = OUTPUT_SIZE_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, OUTPUT_SIZE_PX, OUTPUT_SIZE_PX);

    const outRatio = OUTPUT_SIZE_PX / CROP_VIEWPORT_PX;
    const drawW = dispW * outRatio;
    const drawH = dispH * outRatio;
    const drawX = (OUTPUT_SIZE_PX - drawW) / 2 + offset.x * outRatio;
    const drawY = (OUTPUT_SIZE_PX - drawH) / 2 + offset.y * outRatio;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    let compressed = canvas.toDataURL('image/webp', 0.82);
    if (!compressed.startsWith('data:image/webp')) {
      compressed = canvas.toDataURL('image/jpeg', 0.82);
    }

    onSave(compressed);
  };

  return (
    <div className="rounded-2xl bg-krem border border-khaki/35 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-hijau">Editor Foto Profil (1:1)</p>
          <p className="text-xs text-cokelat/75 flex items-center gap-1 mt-0.5">
            <Move className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Geser foto dan atur perbesaran sebelum disimpan</span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetView}
          className="min-h-[36px] px-2.5 py-1 rounded-xl bg-white border border-khaki/35 text-xs font-medium text-cokelat hover:bg-khaki/15 flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Posisi</span>
        </button>
      </div>

      {loadError ? (
        <div className="rounded-xl bg-merah/10 border border-merah/30 p-3 text-xs font-medium text-merah">
          {loadError}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: CROP_VIEWPORT_PX, height: CROP_VIEWPORT_PX }}
            className="relative overflow-hidden rounded-2xl bg-cokelat/10 border-2 border-cokelat/40 touch-none select-none cursor-grab active:cursor-grabbing"
          >
            {naturalSize && (
              <img
                src={imageSrc}
                alt="Pratinjau area potong foto profil"
                draggable={false}
                style={{
                  width: `${dispW}px`,
                  height: `${dispH}px`,
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
                className="absolute max-w-none pointer-events-none select-none"
              />
            )}

            {/* Lingkaran panduan avatar 1:1 */}
            <div
              aria-hidden="true"
              className="absolute inset-2 rounded-full border-2 border-dashed border-krem/90 shadow-[0_0_0_9999px_rgba(78,52,46,0.32)] pointer-events-none"
            />
          </div>

          <div className="w-full max-w-xs flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.2)}
              aria-label="Perkecil foto"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-khaki/35 text-cokelat hover:bg-khaki/15 flex items-center justify-center shrink-0"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              aria-label="Atur zoom foto profil"
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              className="flex-1 accent-hijau cursor-pointer h-8"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.2)}
              aria-label="Perbesar foto"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-khaki/35 text-cokelat hover:bg-khaki/15 flex items-center justify-center shrink-0"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <p className="font-mono text-[11px] text-cokelat/70 tabular-nums">
            Zoom {zoom.toFixed(2)}× · Hasil {OUTPUT_SIZE_PX}×{OUTPUT_SIZE_PX} px (terkompresi)
          </p>
        </div>
      )}

      <div className="pt-2 border-t border-khaki/25 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-khaki/40 text-xs sm:text-sm font-semibold text-cokelat hover:bg-khaki/15 transition-colors whitespace-nowrap"
        >
          Batal / Reset
        </button>
        <button
          type="button"
          disabled={!naturalSize || Boolean(loadError)}
          onClick={handleSaveCropped}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-hijau text-krem hover:bg-hijau/90 disabled:opacity-50 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Simpan Foto</span>
        </button>
      </div>
    </div>
  );
}
