# FILMYVERSE

**Don't Just Watch Bollywood. Become Part of It.**

A mobile-first, QR-accessible web photo booth. A visitor scans one permanent QR code, opens the site in their phone's browser (no app, no sign-in), takes or uploads a portrait, picks a scene and Bollywood-inspired co-stars, arranges a movie poster, and downloads the finished photo.

This repository contains **Phase 1** of the governing FILMYVERSE project spec (kept outside this public repo): the complete photo-compositing flow with **no AI and no backend**. Everything runs in the visitor's browser.

## What works in this release

| Area | Status |
|---|---|
| Welcome, privacy summary, consent before capture | Done |
| Portrait: camera capture (front/rear switch, retake/accept) or upload; crop and zoom | Done |
| Scene: 10-scene library by universe; upload or photograph your own background; zoom/reposition in the editor | Done |
| Cast: 20 original characters, 10 data-driven universes, search, multi-select, limit (default 4), remove, clear | Done |
| Editor: drag, pinch-resize/rotate, handles, flip, layer order, delete, undo, reset layout; keyboard and mouse-wheel support | Done |
| Look: photo shape (arch/rounded/oval/square), gold border, 5 frames, 5 effects, title and tagline | Done |
| Output: 4:5, 3:4 or 16:9; High or Standard size; JPEG export; download; native share where supported | Done |
| Create Another clears all visitor images and state | Done |
| Upload safety: byte-signature check, size and pixel limits, re-encode (strips EXIF/GPS), EXIF orientation honoured | Done |
| Strict security headers / CSP for Vercel | Done (verified in tests) |
| Person segmentation (Phase 2), live AR (Phase 3), admin, cloud storage, photo QR links (Phase 4) | **Not built**. See `docs/IMPLEMENTATION_PLAN.md` |

Without segmentation, the visitor's photo is placed as a framed insert (an arch, oval or rounded card with a gold border) rather than a cut-out. The app does not pretend otherwise.

## Quick start

Requires Node 20+.

```bash
npm ci
npm run dev            # http://localhost:5173 (camera needs https or localhost)
```

| Command | Purpose |
|---|---|
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve `dist/` with the **same security headers as production** |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright, Chrome, fake camera). Set `CHROME_PATH` if Chrome is not at `/usr/bin/google-chrome`; or run `npx playwright install chromium` and remove `executablePath` |
| `npm run assets:build` | Re-render the original demo artwork and `public/assets/manifest.json` (~3 min) |
| `npm run assets:validate` | Check every manifest entry: file exists, format, dimensions, transparency, license status |
| `node scripts/asset-doc.mjs` | Regenerate `docs/ASSET_MANIFEST.md` |
| `npm run qr -- https://<deployed-url>` | Make the permanent application QR (refuses non-HTTPS/placeholder URLs) |

## Configuration

Copy `.env.example`. **No variables are required** for this release. Every value has a safe default. Only `VITE_*` variables reach the browser, so they must never hold secrets.

## Adding or replacing assets (no code changes)

1. Put the file under `public/assets/backgrounds/<category>/` or `public/assets/characters/…` (characters must be transparent PNG/WebP), plus a thumbnail under `public/assets/thumbnails/`.
2. Add an entry to `public/assets/manifest.json` with `licenseStatus` (`original`, `verified` or `licensed`), `source`, real `width`/`height`, and `enabled: true`.
3. Run `npm run assets:validate`, then `node scripts/asset-doc.mjs`, and record the license in `docs/OPEN_SOURCE_ASSETS.md`.

The app shows only enabled assets with a publishable license, and rejects malformed paths. Categories live in the same file.

## Project structure

```
src/
  App.tsx                  step flow, history/back-button, session reset
  config.ts                safe runtime config + output sizes
  types.ts                 composition data model (structured, normalised coordinates)
  components/              CameraCapture, CropView, CompositionStage (editor canvas), dialogs
  screens/                 Welcome, Portrait, Background, Cast, Editor, Preview, Done
  features/composition/    reducer (undo, layer order, bounds) + geometry (cover-fit, hit-test)
  services/
    assets/manifest.ts     validates the untrusted manifest
    image/                 upload validation (signatures, dimensions) + local image store
    camera/                getUserMedia wrapper with readable errors
    rendering/             ONE renderer used for both editor preview and export
    export/                JPEG export, download, Web Share
scripts/                   asset generation/validation, QR, fixtures
tests/unit, tests/e2e      Vitest, Playwright
docs/                      plan, security, privacy, deployment, test plan, licenses, assets
```

## Known limitations

- No background removal yet: the portrait is a framed insert, not a cut-out (Phase 2).
- Not yet tested on real phones. Automated tests ran in Chrome 158 (desktop and Pixel 7 emulation) with a fake camera. iOS Safari and real Android are **untested**; see `docs/TEST_PLAN.md`.
- Brand: no Tech Mahindra logo is included; the welcome screen has a configurable slot for approved files.
- Demo artwork is original but stylised placeholder art; it is marked `approved: false` pending sign-off.
- Download on iOS opens via Files/Downloads; the Done screen also lets visitors press and hold the image to save it.
- HEIC uploads are not accepted directly. iOS normally converts to JPEG when picking from Photos.

## Hosting (GitHub Pages)

`.github/workflows/pages.yml` runs on every push to `main`: it generates the demo artwork (unless `public/assets/manifest.json` is committed), validates assets, typechecks, lints, runs unit tests, builds, and publishes `dist/` to the `gh-pages` branch. Browser tests run in a parallel job. Any failure opens a GitHub issue with the log tail.

GitHub Pages cannot send custom HTTP headers, so the CSP is also set by a `<meta>` tag in `index.html`. Headers such as `frame-ancestors`, `Permissions-Policy` and HSTS apply only on hosts that support them (e.g. Vercel via `vercel.json`). For the event, prefer Vercel or another host with header support; see `docs/DEPLOYMENT.md`.

Generated artwork (`public/assets/`) and test fixtures are git-ignored and rebuilt in CI. To ship approved assets instead, commit them with their `manifest.json` (remove `public/assets/` from `.gitignore`).
