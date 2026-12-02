// Runtime configuration. Only VITE_* variables are exposed to the browser, so
// nothing here may be secret. Every value has a safe default so the core
// local photo flow works with no configuration at all.

function num(value: string | undefined, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!value || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

const env = import.meta.env;

/** Resolves a site-absolute asset path ("/assets/x.webp") against the deployed
 *  base, so the app works at a domain root (Vercel) or a sub-path (GitHub Pages). */
export function assetUrl(path: string): string {
  if (!path) return path;
  return `${env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

export const config = {
  appName: 'FILMYVERSE',
  tagline: "Don't Just Watch Bollywood. Become Part of It.",
  /** Public URL, used only for display. Empty in local development. */
  publicAppUrl: (env.VITE_PUBLIC_APP_URL ?? '').trim(),
  /** Text shown beside the FILMYVERSE mark on the welcome screen. Leave empty
   *  until approved brand wording/logo files are supplied. */
  presenterText: (env.VITE_PRESENTER_TEXT ?? '').trim(),
  /** Optional approved logo under /assets/branding/. Empty = not shown. */
  presenterLogo: assetUrl((env.VITE_PRESENTER_LOGO ?? '').trim()),
  /** Shown in the privacy notice. Must be supplied by the event owner. */
  privacyContact: (env.VITE_PRIVACY_CONTACT ?? '').trim(),
  maxCharacters: num(env.VITE_MAX_CHARACTERS, 4, 1, 8),
  upload: {
    maxBytes: num(env.VITE_UPLOAD_MAX_MB, 15, 1, 40) * 1024 * 1024,
    /** Header-declared pixel count above which we refuse to decode. */
    maxPixels: 50_000_000,
    /** Images are re-encoded at most this long on their long edge. */
    maxEdge: 4096,
    minEdge: 200,
  },
  manifestUrl: assetUrl('/assets/manifest.json'),
} as const;

export const ASPECTS = {
  '4:5': { label: 'Portrait 4:5', width: 1600, height: 2000 },
  '3:4': { label: 'Portrait 3:4', width: 1500, height: 2000 },
  '16:9': { label: 'Landscape 16:9', width: 2400, height: 1350 },
} as const;
