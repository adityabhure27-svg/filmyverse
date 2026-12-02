# Security

## Threat assumptions (Phase 1)

- Anyone with the QR/URL can open the app. There are no accounts, no server endpoints and no storage, so the attack surface is the static site and the browser.
- Uploaded files are untrusted and may be malformed, oversized or disguised (SVG/HTML renamed `.jpg`).
- The asset manifest is treated as untrusted input even though it is first-party.
- Main risks: malicious files reaching a decoder, XSS through injected content, leaking visitor photos, third-party script supply chain, clickjacking.

## Controls in place

| Control | Where |
|---|---|
| No secrets anywhere; only `VITE_*` public config; `.env*` git-ignored | `src/config.ts`, `.gitignore`, `.env.example` |
| Upload validation by **byte signature** (JPEG/PNG/WebP only), size limit, header-declared pixel limit (blocks decompression bombs **before** decoding), minimum size | `src/services/image/fileValidation.ts` (unit-tested) |
| Images decoded with `createImageBitmap` and re-drawn to canvas: strips metadata (EXIF GPS), never rendered as HTML, never stored under user filenames | `src/services/image/localImages.ts` |
| Random, non-identifying export filenames | `exportFilename()` |
| Manifest parsing: allow-listed ids, `/assets/…` paths only, no `..`, publishable licenses only | `src/services/assets/manifest.ts` (unit-tested) |
| No `eval`/`new Function`/`dangerouslySetInnerHTML`; enforced by lint rules | `eslint.config.js` |
| Strict CSP: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'none'`, `base-uri 'none'` | `vercel.json` |
| `Permissions-Policy: camera=(self)`, microphone/geolocation off; `X-Frame-Options: DENY`; `nosniff`; `no-referrer`; HSTS; COOP | `vercel.json` |
| The local preview server sends the same headers, and e2e tests assert them, with **zero CSP violations** and **zero external requests** | `vite.config.ts`, `tests/e2e` |
| Camera tracks stopped on capture, cancel and unmount (tested) | `CameraCapture.tsx` |
| Pinned dependencies, lockfile, `npm audit` clean, no CDNs | `package.json` |

## Not applicable yet (Phase 4 requirements)

Admin authentication, server-side validation, rate limiting, storage policies, signed URLs and retention jobs. There is **no admin route** in this build, so no open admin panel exists. When a backend is added: Supabase RLS, private buckets, short-lived signed URLs, service-role key server-side only, server-side re-validation of uploads, rate limits on every public endpoint, and add the Supabase origin to `connect-src`/`img-src`.

## Known risks

- Browser image decoders are the main residual risk for malicious files; mitigated by signature and dimension checks and by keeping browsers current.
- CSP changes will be needed for MediaPipe (`'wasm-unsafe-eval'`); self-host model files rather than allowing a CDN.
