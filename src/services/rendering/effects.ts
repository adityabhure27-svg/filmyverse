import type { EffectId } from '../../types';

export const EFFECTS: { id: EffectId; label: string }[] = [
  { id: 'vignette', label: 'Vignette' },
  { id: 'golden-hour', label: 'Golden hour' },
  { id: 'light-leak', label: 'Light leak' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'film-grain', label: 'Film grain' },
];

/** Deterministic PRNG so effects look identical in preview and export. */
export function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 100000) / 100000;
  };
}

let grainTile: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (grainTile) return grainTile;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(128, 128);
  const r = seeded(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(r() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c;
  return c;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

export function drawEffects(ctx: CanvasRenderingContext2D, effects: EffectId[], w: number, h: number): void {
  const unit = Math.min(w, h);
  for (const e of effects) {
    ctx.save();
    switch (e) {
      case 'vignette': {
        const g = ctx.createRadialGradient(w / 2, h / 2, unit * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.6)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        break;
      }
      case 'golden-hour':
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = 'rgba(255,170,60,0.55)';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(255,190,90,0.08)';
        ctx.fillRect(0, 0, w, h);
        break;
      case 'light-leak': {
        ctx.globalCompositeOperation = 'screen';
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, unit * 0.9);
        g.addColorStop(0, 'rgba(255,120,60,0.65)');
        g.addColorStop(0.5, 'rgba(255,60,90,0.25)');
        g.addColorStop(1, 'rgba(255,60,90,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        const g2 = ctx.createRadialGradient(w, h, 0, w, h, unit * 0.6);
        g2.addColorStop(0, 'rgba(255,210,120,0.45)');
        g2.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
        break;
      }
      case 'sparkle': {
        const r = seeded(2026);
        ctx.shadowColor = 'rgba(255,230,160,0.9)';
        ctx.shadowBlur = unit * 0.012;
        for (let i = 0; i < 46; i++) {
          const x = r() * w;
          const y = r() * h;
          // keep the centre (faces) mostly clear
          if (Math.abs(x - w / 2) < w * 0.22 && y > h * 0.2 && y < h * 0.7 && r() > 0.2) continue;
          ctx.fillStyle = r() > 0.4 ? 'rgba(255,236,180,0.95)' : 'rgba(255,255,255,0.9)';
          star(ctx, x, y, unit * (0.006 + r() * 0.016));
        }
        break;
      }
      case 'film-grain': {
        const pattern = ctx.createPattern(grain(), 'repeat');
        if (pattern) {
          ctx.globalCompositeOperation = 'overlay';
          ctx.globalAlpha = 0.16;
          const k = Math.max(1, unit / 900);
          ctx.scale(k, k);
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w / k, h / k);
        }
        break;
      }
    }
    ctx.restore();
  }
}
