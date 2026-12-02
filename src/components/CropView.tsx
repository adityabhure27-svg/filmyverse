import { useEffect, useRef, useState } from 'react';
import { clamp, coverRect } from '../features/composition/geometry';
import type { LocalImage } from '../types';

export const CROP_ASPECTS = [
  { id: '3:4', label: '3:4', value: 3 / 4 },
  { id: '1:1', label: 'Square', value: 1 },
  { id: '4:5', label: '4:5', value: 4 / 5 },
  { id: 'orig', label: 'Original', value: 0 },
] as const;

export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Maps the visible crop window back to source-image pixels. */
export function cropToSource(img: { width: number; height: number }, aspect: number, zoom: number, panX: number, panY: number): CropRect {
  const a = aspect || img.width / img.height;
  const fw = 1000;
  const fh = fw / a;
  const r = coverRect(img.width, img.height, fw, fh, zoom, panX, panY);
  const k = img.width / r.w;
  return {
    x: clamp(-r.x * k, 0, img.width),
    y: clamp(-r.y * k, 0, img.height),
    w: Math.min(img.width, fw * k),
    h: Math.min(img.height, fh * k),
  };
}

interface Props {
  image: LocalImage;
  onDone: (rect: CropRect) => void;
  onCancel: () => void;
  busy?: boolean;
}

export function CropView({ image, onDone, onCancel, busy }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [aspectId, setAspectId] = useState<(typeof CROP_ASPECTS)[number]['id']>('3:4');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const aspect = CROP_ASPECTS.find((a) => a.id === aspectId)!.value || image.width / image.height;

  useEffect(() => {
    const c = canvasRef.current;
    const box = boxRef.current;
    if (!c || !box) return;
    const draw = () => {
      const w = box.clientWidth;
      const h = w / aspect;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      const r = coverRect(image.width, image.height, c.width, c.height, zoom, pan.x, pan.y);
      ctx.drawImage(image.bitmap, r.x, r.y, r.w, r.h);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(box);
    return () => ro.disconnect();
  }, [image, aspect, zoom, pan]);

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const box = boxRef.current;
    if (!d || !box) return;
    const w = box.clientWidth;
    const h = w / aspect;
    const r = coverRect(image.width, image.height, w, h, zoom, 0, 0);
    const overX = (r.w - w) / 2 || Infinity;
    const overY = (r.h - h) / 2 || Infinity;
    setPan({ x: clamp(d.px + (e.clientX - d.x) / overX, -1, 1), y: clamp(d.py + (e.clientY - d.y) / overY, -1, 1) });
  };
  const nudge = (e: React.KeyboardEvent) => {
    const step = 0.05;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    setPan((p) => ({ x: clamp(p.x + m[0], -1, 1), y: clamp(p.y + m[1], -1, 1) }));
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        ref={boxRef}
        className="crop"
        style={{ aspectRatio: String(aspect), maxHeight: '58dvh', width: `min(100%, calc(58dvh * ${aspect}))` }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        tabIndex={0}
        onKeyDown={nudge}
        role="group"
        aria-label="Crop area. Drag or use arrow keys to reposition."
      >
        <canvas ref={canvasRef} />
        <div className="crop-grid" />
      </div>
      <div className="tool-row" style={{ justifyContent: 'center' }}>
        <div className="seg" role="group" aria-label="Crop shape">
          {CROP_ASPECTS.map((a) => (
            <button key={a.id} type="button" aria-pressed={a.id === aspectId} onClick={() => { setAspectId(a.id); setPan({ x: 0, y: 0 }); }}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
      <label className="field" style={{ maxWidth: 460, margin: '0 auto', width: '100%' }}>
        <span className="tool-label">Zoom</span>
        <input className="range" type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      <div className="tool-row" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Choose another
        </button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onDone(cropToSource(image, aspect, zoom, pan.x, pan.y))}>
          {busy ? <span className="spinner" aria-hidden="true" /> : null} Use this crop
        </button>
      </div>
    </div>
  );
}
