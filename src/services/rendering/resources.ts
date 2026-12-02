import type { AssetLibrary, Composition } from '../../types';
import { loadAssetImage } from '../assets/manifest';
import { getLocalImage } from '../image/localImages';
import type { Drawable, Resources } from './render';
import { BODY_FONT, DISPLAY_FONT } from './decor';

/** Loads everything a composition needs to draw. Missing items are skipped
 *  (and reported) rather than failing the whole render. */
export async function resolveResources(c: Composition, lib: AssetLibrary): Promise<{ res: Resources; missing: string[] }> {
  const missing: string[] = [];
  let background: Drawable | null = null;
  const src = c.background.source;
  if (src?.type === 'library') {
    const asset = lib.backgrounds.find((b) => b.id === src.id);
    try {
      if (!asset) throw new Error('unknown');
      const img = await loadAssetImage(asset.image);
      background = { source: img, width: img.naturalWidth, height: img.naturalHeight };
    } catch {
      missing.push('background');
    }
  } else if (src?.type === 'local') {
    const img = getLocalImage(src.key);
    if (img) background = { source: img.bitmap, width: img.width, height: img.height };
    else missing.push('background');
  }

  const layers = new Map<string, Drawable>();
  await Promise.all(
    c.layers.map(async (l) => {
      if (l.kind === 'portrait') {
        const img = getLocalImage(l.ref);
        if (img) layers.set(l.id, { source: img.bitmap, width: img.width, height: img.height });
        else missing.push(l.id);
        return;
      }
      const asset = lib.characters.find((a) => a.id === l.ref);
      try {
        if (!asset) throw new Error('unknown');
        const img = await loadAssetImage(asset.image);
        layers.set(l.id, { source: img, width: img.naturalWidth, height: img.naturalHeight });
      } catch {
        missing.push(l.id);
      }
    }),
  );
  return { res: { background, layers }, missing };
}

/** Canvas text silently falls back if a web font is not loaded yet. */
export async function ensureFonts(): Promise<void> {
  if (!('fonts' in document)) return;
  await Promise.allSettled([
    document.fonts.load(`64px ${DISPLAY_FONT}`),
    document.fonts.load(`600 32px ${BODY_FONT}`),
  ]);
}
