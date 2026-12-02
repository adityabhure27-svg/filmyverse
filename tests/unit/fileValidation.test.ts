import { describe, expect, it } from 'vitest';
import { UploadError, readDimensions, sniffFormat, validateHeader } from '../../src/services/image/fileValidation';

const limits = { maxBytes: 15 * 1024 * 1024, maxPixels: 50_000_000, minEdge: 200 };

function png(w: number, h: number): Uint8Array {
  const b = new Uint8Array(33);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const dv = new DataView(b.buffer);
  dv.setUint32(16, w);
  dv.setUint32(20, h);
  return b;
}

function jpeg(w: number, h: number): Uint8Array {
  // SOI, APP0 (len 16), SOF0
  const b = new Uint8Array(2 + 18 + 19);
  b.set([0xff, 0xd8]);
  b.set([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0], 2);
  const sof = 20;
  b.set([0xff, 0xc0, 0x00, 0x11, 0x08], sof);
  const dv = new DataView(b.buffer);
  dv.setUint16(sof + 5, h);
  dv.setUint16(sof + 7, w);
  return b;
}

function webpVP8X(w: number, h: number): Uint8Array {
  const b = new Uint8Array(30);
  b.set([...'RIFF'].map((c) => c.charCodeAt(0)), 0);
  b.set([...'WEBPVP8X'].map((c) => c.charCodeAt(0)), 8);
  const W = w - 1;
  const H = h - 1;
  b.set([W & 255, (W >> 8) & 255, (W >> 16) & 255, H & 255, (H >> 8) & 255, (H >> 16) & 255], 24);
  return b;
}

const text = (s: string) => new TextEncoder().encode(s);

describe('sniffFormat', () => {
  it('recognises real image signatures', () => {
    expect(sniffFormat(png(10, 10))).toBe('png');
    expect(sniffFormat(jpeg(10, 10))).toBe('jpeg');
    expect(sniffFormat(webpVP8X(10, 10))).toBe('webp');
  });
  it('rejects SVG, HTML, executables and GIF regardless of name', () => {
    expect(sniffFormat(text('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull();
    expect(sniffFormat(text('<!doctype html><script>alert(1)</script>'))).toBeNull();
    expect(sniffFormat(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBeNull();
    expect(sniffFormat(text('GIF89a'))).toBeNull();
    expect(sniffFormat(new Uint8Array())).toBeNull();
  });
});

describe('readDimensions', () => {
  it('reads PNG, JPEG and WebP header dimensions', () => {
    expect(readDimensions(png(1234, 567), 'png')).toEqual({ width: 1234, height: 567 });
    expect(readDimensions(jpeg(4000, 3000), 'jpeg')).toEqual({ width: 4000, height: 3000 });
    expect(readDimensions(webpVP8X(2048, 1536), 'webp')).toEqual({ width: 2048, height: 1536 });
  });
  it('returns null for truncated headers instead of throwing', () => {
    expect(readDimensions(new Uint8Array([0xff, 0xd8, 0xff]), 'jpeg')).toBeNull();
  });
});

describe('validateHeader', () => {
  it('accepts a normal photo', () => {
    expect(validateHeader(2_000_000, jpeg(3000, 4000), limits)).toBe('jpeg');
  });
  it('rejects empty and oversized files', () => {
    expect(() => validateHeader(0, jpeg(10, 10), limits)).toThrow(UploadError);
    expect(() => validateHeader(16 * 1024 * 1024, jpeg(3000, 4000), limits)).toThrow(/too large/);
  });
  it('rejects decompression-bomb dimensions before decoding', () => {
    expect(() => validateHeader(1000, png(30000, 30000), limits)).toThrow(/too many pixels/);
  });
  it('rejects tiny images', () => {
    expect(() => validateHeader(1000, png(50, 50), limits)).toThrow(/too small/);
  });
  it('rejects disguised non-images', () => {
    expect(() => validateHeader(100, text('<svg onload="x()"></svg>'), limits)).toThrow(/JPEG, PNG or WebP/);
  });
});
