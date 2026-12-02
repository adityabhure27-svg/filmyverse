// Validates untrusted image uploads by their actual bytes, not by the file
// name or the browser-supplied MIME type.

export type ImageFormat = 'jpeg' | 'png' | 'webp';

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UploadError';
  }
}

export function sniffFormat(b: Uint8Array): ImageFormat | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 8 && png.every((v, i) => b[i] === v)) return 'png';
  if (
    b.length >= 12 &&
    ascii(b, 0, 4) === 'RIFF' &&
    ascii(b, 8, 4) === 'WEBP'
  ) return 'webp';
  return null;
}

function ascii(b: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = start; i < start + len && i < b.length; i++) s += String.fromCharCode(b[i] ?? 0);
  return s;
}

/** Reads width/height from the file header without decoding pixels, so that
 *  decompression-bomb sized images can be refused before decoding. */
export function readDimensions(b: Uint8Array, format: ImageFormat): { width: number; height: number } | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  try {
    if (format === 'png') {
      if (ascii(b, 12, 4) !== 'IHDR') return null;
      return { width: dv.getUint32(16), height: dv.getUint32(20) };
    }
    if (format === 'webp') {
      const chunk = ascii(b, 12, 4);
      if (chunk === 'VP8X') {
        const w = 1 + (b[24]! | (b[25]! << 8) | (b[26]! << 16));
        const h = 1 + (b[27]! | (b[28]! << 8) | (b[29]! << 16));
        return { width: w, height: h };
      }
      if (chunk === 'VP8L') {
        const bits = dv.getUint32(21, true);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8 ') {
        return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      }
      return null;
    }
    // JPEG: walk markers to the first start-of-frame.
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = dv.getUint16(i + 2);
      const isSOF = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSOF) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
      i += 2 + len;
    }
    return null;
  } catch {
    return null;
  }
}

export interface ValidationLimits {
  maxBytes: number;
  maxPixels: number;
  minEdge: number;
}

/** Checks size, signature and declared dimensions. Throws UploadError with a
 *  visitor-readable message. Header bytes are passed in to keep this pure. */
export function validateHeader(size: number, header: Uint8Array, limits: ValidationLimits): ImageFormat {
  if (size === 0) throw new UploadError('That file is empty. Please choose another photo.');
  if (size > limits.maxBytes) {
    throw new UploadError(`That photo is too large. Please use one under ${Math.round(limits.maxBytes / 1048576)} MB.`);
  }
  const format = sniffFormat(header);
  if (!format) throw new UploadError('Please choose a JPEG, PNG or WebP photo.');
  const dims = readDimensions(header, format);
  if (dims) {
    if (dims.width * dims.height > limits.maxPixels) {
      throw new UploadError('That image has too many pixels to process safely. Please use a smaller photo.');
    }
    if (Math.min(dims.width, dims.height) < limits.minEdge) {
      throw new UploadError('That image is too small. Please use a photo at least 200 pixels on each side.');
    }
  }
  return format;
}
