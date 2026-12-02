import { assetUrl, config } from '../../config';
import type { AssetLibrary, BackgroundAsset, Category, CharacterAsset, LicenseStatus } from '../../types';

const PUBLISHABLE: ReadonlySet<LicenseStatus> = new Set(['original', 'verified', 'licensed']);
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const PATH = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$/;

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function str(v: unknown, max = 80): string | null {
  return typeof v === 'string' && v.length > 0 && v.length <= max ? v : null;
}

function baseAsset(v: unknown, categories: Set<string>) {
  if (!isObj(v)) return null;
  const id = str(v.id, 64);
  const name = str(v.name);
  const category = str(v.category, 64);
  const image = str(v.image, 200);
  const thumbnail = str(v.thumbnail, 200);
  const width = Number(v.width);
  const height = Number(v.height);
  const licenseStatus = v.licenseStatus as LicenseStatus;
  if (!id || !ID.test(id) || !name || !category || !categories.has(category)) return null;
  if (!image || !PATH.test(image) || image.includes('..')) return null;
  if (!thumbnail || !PATH.test(thumbnail) || thumbnail.includes('..')) return null;
  if (!(width > 0 && height > 0)) return null;
  // Only enabled assets with a publishable licence are ever shown.
  if (v.enabled !== true || !PUBLISHABLE.has(licenseStatus)) return null;
  return { id, name, category, image, thumbnail, width, height, licenseStatus, enabled: true };
}

/** Parses an untrusted manifest, dropping anything malformed or unpublishable. */
export function parseManifest(raw: unknown): AssetLibrary {
  if (!isObj(raw)) throw new Error('Asset manifest is not an object');
  const categories: Category[] = (Array.isArray(raw.categories) ? raw.categories : [])
    .filter(isObj)
    .map((c, i) => ({
      id: str(c.id, 64) ?? '',
      name: str(c.name) ?? '',
      tagline: str(c.tagline, 120) ?? undefined,
      order: Number.isFinite(Number(c.order)) ? Number(c.order) : i,
      enabled: c.enabled === true,
    }))
    .filter((c) => c.enabled && ID.test(c.id) && c.name)
    .sort((a, b) => a.order - b.order);
  const ids = new Set(categories.map((c) => c.id));

  const backgrounds: BackgroundAsset[] = (Array.isArray(raw.backgrounds) ? raw.backgrounds : [])
    .map((b) => baseAsset(b, ids))
    .filter((b): b is BackgroundAsset => b !== null);

  const characters: CharacterAsset[] = (Array.isArray(raw.characters) ? raw.characters : [])
    .map((c) => {
      const base = baseAsset(c, ids);
      if (!base || !isObj(c) || c.transparent !== true) return null;
      const pos = c.defaultPosition === 'left' || c.defaultPosition === 'right' ? c.defaultPosition : 'center';
      const scale = Number(c.defaultScale);
      return { ...base, transparent: true, defaultPosition: pos, defaultScale: scale > 0 && scale <= 3 ? scale : 1 };
    })
    .filter((c): c is CharacterAsset => c !== null);

  return { categories, backgrounds, characters };
}

export async function loadLibrary(): Promise<AssetLibrary> {
  const res = await fetch(config.manifestUrl, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Asset manifest request failed (${res.status})`);
  return parseManifest(await res.json());
}

// Full-resolution library images are fetched only when placed on the canvas.
const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadAssetImage(path: string): Promise<HTMLImageElement> {
  let p = imageCache.get(path);
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => {
        imageCache.delete(path);
        reject(new Error(`Could not load ${path}`));
      };
      img.src = assetUrl(path);
    });
    imageCache.set(path, p);
  }
  return p;
}
