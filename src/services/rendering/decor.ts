import type { FrameId, TitleState } from '../../types';

export const FRAMES: { id: FrameId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'gold-classic', label: 'Gold classic' },
  { id: 'marquee', label: 'Marquee lights' },
  { id: 'film-strip', label: 'Film strip' },
  { id: 'poster-billing', label: 'Poster credits' },
];

export const DISPLAY_FONT = '"Rozha One", Georgia, serif';
export const BODY_FONT = 'Poppins, system-ui, sans-serif';

/** Space the frame occupies at each edge, so text sits inside it. */
export function frameInset(frame: FrameId, w: number, h: number): { top: number; bottom: number; side: number } {
  const u = Math.min(w, h);
  switch (frame) {
    case 'gold-classic':
      return { top: u * 0.06, bottom: u * 0.06, side: u * 0.06 };
    case 'marquee':
      return { top: u * 0.075, bottom: u * 0.075, side: u * 0.075 };
    case 'film-strip':
      return { top: u * 0.11, bottom: u * 0.11, side: u * 0.03 };
    case 'poster-billing':
      return { top: u * 0.04, bottom: h * 0.15, side: u * 0.04 };
    default:
      return { top: u * 0.04, bottom: u * 0.04, side: u * 0.04 };
  }
}

function goldGradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#F7E3A3');
  g.addColorStop(0.45, '#D6AD58');
  g.addColorStop(0.55, '#B8892F');
  g.addColorStop(1, '#F7E3A3');
  return g;
}

export function drawFrame(ctx: CanvasRenderingContext2D, frame: FrameId, w: number, h: number): void {
  const u = Math.min(w, h);
  ctx.save();
  switch (frame) {
    case 'gold-classic': {
      const m = u * 0.025;
      ctx.strokeStyle = goldGradient(ctx, 0, 0, w, h);
      ctx.lineWidth = u * 0.012;
      ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
      ctx.lineWidth = u * 0.003;
      const m2 = m + u * 0.018;
      ctx.strokeRect(m2, m2, w - 2 * m2, h - 2 * m2);
      ctx.fillStyle = '#D6AD58';
      for (const [x, y] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]] as const) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-u * 0.02, -u * 0.02, u * 0.04, u * 0.04);
        ctx.fillStyle = '#641B2D';
        ctx.fillRect(-u * 0.009, -u * 0.009, u * 0.018, u * 0.018);
        ctx.restore();
      }
      break;
    }
    case 'marquee': {
      const b = u * 0.06;
      ctx.fillStyle = '#1A0F12';
      ctx.fillRect(0, 0, w, b);
      ctx.fillRect(0, h - b, w, b);
      ctx.fillRect(0, 0, b, h);
      ctx.fillRect(w - b, 0, b, h);
      ctx.strokeStyle = goldGradient(ctx, 0, 0, w, h);
      ctx.lineWidth = u * 0.006;
      ctx.strokeRect(b, b, w - 2 * b, h - 2 * b);
      const step = u * 0.07;
      const bulb = (x: number, y: number) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, u * 0.022);
        g.addColorStop(0, '#FFFBEA');
        g.addColorStop(0.45, '#FFE08A');
        g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, u * 0.022, 0, Math.PI * 2);
        ctx.fill();
      };
      for (let x = b / 2; x <= w; x += step) {
        bulb(x, b / 2);
        bulb(x, h - b / 2);
      }
      for (let y = b / 2 + step; y < h - b / 2; y += step) {
        bulb(b / 2, y);
        bulb(w - b / 2, y);
      }
      break;
    }
    case 'film-strip': {
      const band = u * 0.08;
      ctx.fillStyle = '#0B0A0C';
      ctx.fillRect(0, 0, w, band);
      ctx.fillRect(0, h - band, w, band);
      ctx.fillStyle = '#F6E3B8';
      const hw = u * 0.035;
      const hh = u * 0.03;
      for (let x = u * 0.02; x < w; x += u * 0.065) {
        ctx.beginPath();
        ctx.roundRect(x, band / 2 - hh / 2, hw, hh, hh * 0.25);
        ctx.roundRect(x, h - band / 2 - hh / 2, hw, hh, hh * 0.25);
        ctx.fill();
      }
      break;
    }
    case 'poster-billing': {
      const top = h * 0.86;
      const g = ctx.createLinearGradient(0, h * 0.72, 0, h);
      g.addColorStop(0, 'rgba(17,16,20,0)');
      g.addColorStop(0.45, 'rgba(17,16,20,0.92)');
      g.addColorStop(1, 'rgba(17,16,20,1)');
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = 'rgba(255,245,230,0.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = [
        'FILMYVERSE PRESENTS  ·  STARRING YOU  ·  DIRECTED BY DESTINY',
        'MUSIC BY THE APPLAUSE  ·  DIALOGUES BY YOUR BEST FRIEND  ·  SHOT ON LOCATION IN YOUR IMAGINATION',
      ];
      lines.forEach((line, i) => {
        let size = u * 0.02;
        ctx.font = `600 ${size}px ${BODY_FONT}`;
        const max = w * 0.9;
        const width = ctx.measureText(line).width;
        if (width > max) {
          size *= max / width;
          ctx.font = `600 ${size}px ${BODY_FONT}`;
        }
        ctx.fillText(line, w / 2, top + i * u * 0.035);
      });
      ctx.font = `${u * 0.03}px ${DISPLAY_FONT}`;
      ctx.fillStyle = goldGradient(ctx, w * 0.3, 0, w * 0.7, 0);
      ctx.fillText('NOW SHOWING', w / 2, top + u * 0.095);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, weightFamily: (s: number) => string, start: number, maxWidth: number): number {
  let size = start;
  ctx.font = weightFamily(size);
  const width = ctx.measureText(text).width;
  if (width > maxWidth) size = Math.max(start * 0.35, size * (maxWidth / width));
  ctx.font = weightFamily(size);
  return size;
}

export function drawTitle(
  ctx: CanvasRenderingContext2D,
  text: TitleState,
  frame: FrameId,
  w: number,
  h: number,
  inset: { top: number; bottom: number; side: number },
): void {
  const title = text.title.trim();
  const subtitle = text.subtitle.trim();
  if (!title && !subtitle) return;
  const u = Math.min(w, h);
  const maxW = w - inset.side * 2 - u * 0.06;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const titleSize = title ? fitFont(ctx, title, (s) => `${s}px ${DISPLAY_FONT}`, u * 0.13, maxW) : 0;
  const subSize = subtitle ? fitFont(ctx, subtitle.toUpperCase(), (s) => `600 ${s}px ${BODY_FONT}`, u * 0.032, maxW) : 0;
  const gap = u * 0.02;
  const block = titleSize + (subtitle ? subSize + gap : 0);
  const extraBottom = frame === 'poster-billing' ? 0 : u * 0.02;
  const top = text.position === 'top' ? inset.top + u * 0.03 : h - inset.bottom - extraBottom - block;

  // legibility scrim behind the text
  const scrimTop = text.position === 'top' ? 0 : top - u * 0.08;
  const scrimH = text.position === 'top' ? top + block + u * 0.08 : h - scrimTop;
  const g = ctx.createLinearGradient(0, scrimTop, 0, scrimTop + scrimH);
  if (text.position === 'top') {
    g.addColorStop(0, 'rgba(17,16,20,0.75)');
    g.addColorStop(1, 'rgba(17,16,20,0)');
  } else {
    g.addColorStop(0, 'rgba(17,16,20,0)');
    g.addColorStop(1, 'rgba(17,16,20,0.75)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, scrimTop, w, scrimH);

  if (title) {
    const baseline = top + titleSize * 0.85;
    ctx.font = `${titleSize}px ${DISPLAY_FONT}`;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = u * 0.02;
    ctx.shadowOffsetY = u * 0.006;
    ctx.strokeStyle = '#3A0F1B';
    ctx.lineWidth = titleSize * 0.08;
    ctx.strokeText(title, w / 2, baseline);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = goldGradient(ctx, 0, baseline - titleSize, 0, baseline);
    ctx.fillText(title, w / 2, baseline);
  }
  if (subtitle) {
    ctx.font = `600 ${subSize}px ${BODY_FONT}`;
    ctx.fillStyle = '#FFF5E6';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = u * 0.01;
    ctx.fillText(subtitle.toUpperCase(), w / 2, top + titleSize + gap + subSize * 0.8);
  }
  ctx.restore();
}

export function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number, inset: { top: number; side: number }): void {
  const u = Math.min(w, h);
  ctx.save();
  ctx.font = `${u * 0.03}px ${DISPLAY_FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255,245,230,0.85)';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = u * 0.008;
  ctx.fillText('FILMYVERSE', w - inset.side - u * 0.015, inset.top + u * 0.01);
  ctx.restore();
}
