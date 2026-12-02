import type { Layer } from '../../types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Cover-fits an image into a canvas without stretching. `zoom` >= 1 enlarges
 *  past cover; `panX/panY` in -1..1 slide across the overflow. */
export function coverRect(iw: number, ih: number, cw: number, ch: number, zoom = 1, panX = 0, panY = 0): Rect {
  const k = Math.max(cw / iw, ch / ih) * Math.max(1, zoom);
  const w = iw * k;
  const h = ih * k;
  const overX = (w - cw) / 2;
  const overY = (h - ch) / 2;
  return { x: -overX + clamp(panX, -1, 1) * overX, y: -overY + clamp(panY, -1, 1) * overY, w, h };
}

/** Pixel box of a layer, before rotation. */
export function layerSize(layer: Layer, aspect: number, ch: number): { w: number; h: number } {
  const h = layer.scale * ch;
  return { w: h * aspect, h };
}

/** True if canvas point (px, py) is inside the rotated layer box. */
export function hitLayer(px: number, py: number, layer: Layer, aspect: number, cw: number, ch: number, pad = 0): boolean {
  const { w, h } = layerSize(layer, aspect, ch);
  const cx = layer.cx * cw;
  const cy = layer.cy * ch;
  const r = (-layer.rotation * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const lx = dx * Math.cos(r) - dy * Math.sin(r);
  const ly = dx * Math.sin(r) + dy * Math.cos(r);
  return Math.abs(lx) <= w / 2 + pad && Math.abs(ly) <= h / 2 + pad;
}

/** Topmost layer under the point, or null. */
export function hitTest(
  px: number,
  py: number,
  layers: Layer[],
  aspectOf: (l: Layer) => number,
  cw: number,
  ch: number,
): string | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i]!;
    if (hitLayer(px, py, l, aspectOf(l), cw, ch)) return l.id;
  }
  return null;
}

/** Distance and angle between two pointers, for pinch-zoom/rotate. */
export function pinch(a: { x: number; y: number }, b: { x: number; y: number }) {
  return { dist: Math.hypot(b.x - a.x, b.y - a.y), angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
}

export const SCALE_MIN = 0.08;
export const SCALE_MAX = 1.6;
