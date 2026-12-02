import type { AssetLibrary, Composition } from '../../types';
import { randomId } from '../image/localImages';
import { canvasSize, renderComposition } from '../rendering/render';
import { ensureFonts, resolveResources } from '../rendering/resources';

export type Quality = 'high' | 'standard';

export interface ExportResult {
  blob: Blob;
  filename: string;
  width: number;
  height: number;
}

/** Safe, non-identifying filename. */
export function exportFilename(id = randomId(5)): string {
  return `filmyverse-photo-${id.replace(/[^a-z0-9]/gi, '').slice(0, 16)}.jpg`;
}

/** Lower-memory devices get a smaller canvas so export does not crash the tab. */
export function suggestedQuality(): Quality {
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return mem !== undefined && mem <= 2 ? 'standard' : 'high';
}

export async function exportComposition(c: Composition, lib: AssetLibrary, quality: Quality): Promise<ExportResult> {
  await ensureFonts();
  const { res, missing } = await resolveResources(c, lib);
  if (missing.length) throw new Error('Some images could not be loaded. Please check your connection and try again.');
  const { width, height } = canvasSize(c, quality === 'high' ? 1 : 0.6);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not create the photo.');
  renderComposition(ctx, c, res, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  canvas.width = 0;
  canvas.height = 0;
  if (!blob) throw new Error('The photo could not be generated on this device. Try the smaller size.');
  return { blob, filename: exportFilename(), width, height };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser time to start the download before releasing the URL.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function canShareFile(blob: Blob, filename: string): boolean {
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [new File([blob], filename, { type: blob.type })] });
  } catch {
    return false;
  }
}

/** Resolves 'shared' or 'cancelled'; throws on real failures. */
export async function shareBlob(blob: Blob, filename: string): Promise<'shared' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type });
  try {
    await navigator.share({ files: [file], title: 'My FILMYVERSE poster' });
    return 'shared';
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    throw e;
  }
}
