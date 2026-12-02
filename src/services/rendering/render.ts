// The single source of truth for how a composition looks. The editor preview
// and the exported photo both call renderComposition, so the preview is an
// accurate picture of the download. Editor handles are drawn in the DOM, never here.
import { ASPECTS } from '../../config';
import { coverRect, layerSize } from '../../features/composition/geometry';
import type { Composition, Layer, PortraitShape } from '../../types';
import { drawEffects } from './effects';
import { drawFrame, drawTitle, drawWatermark, frameInset } from './decor';

export interface Drawable {
  source: CanvasImageSource;
  width: number;
  height: number;
}

export interface Resources {
  background: Drawable | null;
  /** keyed by layer id */
  layers: Map<string, Drawable>;
}

export function canvasSize(c: Composition, scale = 1) {
  const a = ASPECTS[c.aspect];
  return { width: Math.round(a.width * scale), height: Math.round(a.height * scale) };
}

export function shapePath(ctx: CanvasRenderingContext2D, shape: PortraitShape, w: number, h: number): void {
  const x = -w / 2;
  const y = -h / 2;
  ctx.beginPath();
  switch (shape) {
    case 'circle':
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'arch': {
      const r = w / 2;
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(0, y + r, r, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      break;
    }
    case 'rounded': {
      const r = Math.min(w, h) * 0.08;
      ctx.roundRect(x, y, w, h, r);
      break;
    }
    default:
      ctx.rect(x, y, w, h);
  }
}

function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer, d: Drawable, c: Composition, cw: number, ch: number): void {
  const { w, h } = layerSize(layer, d.width / d.height, ch);
  ctx.save();
  ctx.translate(layer.cx * cw, layer.cy * ch);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  if (layer.flipX) ctx.scale(-1, 1);
  if (layer.kind === 'portrait') {
    const unit = Math.min(cw, ch);
    // soft drop shadow lifts the photo off the scene
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = unit * 0.03;
    ctx.shadowOffsetY = unit * 0.01;
    shapePath(ctx, c.portraitShape, w, h);
    ctx.fillStyle = '#111014';
    ctx.fill();
    ctx.restore();
    ctx.save();
    shapePath(ctx, c.portraitShape, w, h);
    ctx.clip();
    ctx.drawImage(d.source, -w / 2, -h / 2, w, h);
    ctx.restore();
    if (c.portraitBorder) {
      shapePath(ctx, c.portraitShape, w, h);
      ctx.lineWidth = unit * 0.014;
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      g.addColorStop(0, '#F2D58A');
      g.addColorStop(0.5, '#B8892F');
      g.addColorStop(1, '#F2D58A');
      ctx.strokeStyle = g;
      ctx.stroke();
      shapePath(ctx, c.portraitShape, w - unit * 0.03, h - unit * 0.03);
      ctx.lineWidth = unit * 0.003;
      ctx.strokeStyle = 'rgba(255,245,230,0.8)';
      ctx.stroke();
    }
  } else {
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = Math.min(cw, ch) * 0.02;
    ctx.drawImage(d.source, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

export function renderComposition(
  ctx: CanvasRenderingContext2D,
  c: Composition,
  res: Resources,
  cw: number,
  ch: number,
): void {
  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  ctx.imageSmoothingQuality = 'high';
  // 1. Background (or a neutral stage when none chosen yet)
  if (res.background) {
    const r = coverRect(res.background.width, res.background.height, cw, ch, c.background.zoom, c.background.panX, c.background.panY);
    ctx.drawImage(res.background.source, r.x, r.y, r.w, r.h);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, '#2A1020');
    g.addColorStop(1, '#111014');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);
  }
  // 2-4. Rear characters, portrait, front characters: array order is render order.
  for (const layer of c.layers) {
    const d = res.layers.get(layer.id);
    if (d) drawLayer(ctx, layer, d, c, cw, ch);
  }
  // 5. Effects, 6. title and frame
  drawEffects(ctx, c.effects, cw, ch);
  const inset = frameInset(c.frame, cw, ch);
  drawTitle(ctx, c.text, c.frame, cw, ch, inset);
  drawFrame(ctx, c.frame, cw, ch);
  drawWatermark(ctx, cw, ch, inset);
  ctx.restore();
}
