import { config } from '../../config';
import type { LocalImage } from '../../types';
import { UploadError, validateHeader } from './fileValidation';

// Visitor images live only in this map, inside this tab. Nothing is uploaded.
const store = new Map<string, LocalImage>();

export function randomId(bytes = 8): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return Array.from(a, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function getLocalImage(key: string): LocalImage | undefined {
  return store.get(key);
}

export function releaseLocalImage(key: string | undefined | null): void {
  if (!key) return;
  const img = store.get(key);
  if (img) {
    img.bitmap.close();
    store.delete(key);
  }
}

export function releaseAllLocalImages(): void {
  for (const img of store.values()) img.bitmap.close();
  store.clear();
}

/** Draws a source into a fresh canvas (optionally scaled) and returns a new
 *  bitmap. This re-encodes pixels and drops all metadata, including EXIF GPS. */
async function normalise(source: CanvasImageSource, w: number, h: number, maxEdge: number): Promise<LocalImage> {
  const k = Math.min(1, maxEdge / Math.max(w, h));
  const width = Math.max(1, Math.round(w * k));
  const height = Math.max(1, Math.round(h * k));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new UploadError('This browser could not process the image.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  const bitmap = await createImageBitmap(canvas);
  canvas.width = 0;
  canvas.height = 0;
  const key = randomId();
  const img = { key, bitmap, width, height };
  store.set(key, img);
  return img;
}

/** Validates and decodes an untrusted file. EXIF orientation is applied by
 *  the browser decoder (`imageOrientation: 'from-image'`). */
export async function importFile(file: File): Promise<LocalImage> {
  const header = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
  validateHeader(file.size, header, config.upload);
  let decoded: ImageBitmap;
  try {
    decoded = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new UploadError('We could not read that image. It may be damaged. Please try another photo.');
  }
  try {
    if (decoded.width * decoded.height > config.upload.maxPixels) {
      throw new UploadError('That image has too many pixels to process safely. Please use a smaller photo.');
    }
    return await normalise(decoded, decoded.width, decoded.height, config.upload.maxEdge);
  } finally {
    decoded.close();
  }
}

/** Captures the current video frame. Mirrors when the preview is mirrored,
 *  so the photo matches what the visitor saw. */
export async function importVideoFrame(video: HTMLVideoElement, mirror: boolean): Promise<LocalImage> {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) throw new UploadError('The camera is not ready yet. Please try again.');
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new UploadError('This browser could not capture the photo.');
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
  const img = await normalise(canvas, w, h, config.upload.maxEdge);
  canvas.width = 0;
  return img;
}

/** Crops a stored image to a rectangle (source pixel units) and stores the result. */
export async function cropLocalImage(src: LocalImage, rect: { x: number; y: number; w: number; h: number }): Promise<LocalImage> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(rect.w));
  canvas.height = Math.max(1, Math.round(rect.h));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new UploadError('This browser could not crop the image.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src.bitmap, rect.x, rect.y, rect.w, rect.h, 0, 0, canvas.width, canvas.height);
  const img = await normalise(canvas, canvas.width, canvas.height, config.upload.maxEdge);
  canvas.width = 0;
  return img;
}
