# Open-source libraries, models and assets

Verified 2 Dec 2026 from each package's `package.json`/LICENSE in `node_modules` (installed from the npm registry, versions pinned exactly, lockfile committed). `npm audit --omit=dev`: 0 vulnerabilities.

## Shipped to the browser

| Package | Version | Repository | License | Why | Commercial use | Attribution |
|---|---|---|---|---|---|---|
| react, react-dom | 19.3.1 | github.com/react/react | MIT | UI | Yes | Keep notice in source distributions |
| @fontsource/rozha-one | 5.3.0 | github.com/fontsource/font-files (font: Indian Type Foundry) | SIL OFL 1.1 | Display headings and poster titles | Yes, font must not be sold on its own | License shipped at `/licenses/rozha-one-OFL.txt` |
| @fontsource/poppins | 5.3.0 | github.com/fontsource/font-files (font: Poppins Project / ITF) | SIL OFL 1.1 | Body text, taglines | Yes, as above | License shipped at `/licenses/poppins-OFL.txt` |

Production JS bundle: ~290 kB (90 kB gzip). No third-party CDNs, scripts, analytics or trackers.

## Build and test only (not shipped)

| Package | Version | License | Why |
|---|---|---|---|
| vite | 8.4.1 | MIT | Build/dev server |
| @vitejs/plugin-react | 6.3.1 | MIT | JSX transform |
| typescript | 5.9.3 | Apache-2.0 | Type checking (5.9 chosen over 7.x for typescript-eslint compatibility) |
| eslint, typescript-eslint, @eslint/js, eslint-plugin-react-hooks, globals | 10.16.0 / 8.74.0 / 10.0.1 / 7.1.1 / 17.15.0 | MIT | Lint |
| vitest, jsdom | 5.1.2 / 31.0.1 | MIT | Unit tests |
| @playwright/test | 1.65.2 | Apache-2.0 | Browser tests |
| sharp | 0.35.6 | Apache-2.0 (bundles libvips, LGPL-3.0, used as a build tool only) | Rasterising generated artwork, asset validation |
| qrcode | 1.5.4 | MIT | Permanent application QR |

## Models

None in this release. Phase 2 candidate: MediaPipe Tasks Vision. Code is Apache-2.0, but **the segmentation model's own terms must be checked separately** before use, and its source recorded here.

## Evaluated but not installed

| Technology | Reason not installed |
|---|---|
| Three.js | No 3D requirement in Phase 1 |
| MindAR | No face/image tracking requirement |
| AR.js | No marker AR requirement |
| Tailwind CSS | A single design-token stylesheet was sufficient |
| Framer Motion | CSS transitions suffice; respects reduced motion |

## Assets

All backgrounds and characters are original procedural artwork created by this project (`scripts/lib/*.mjs`), with no external images. Full inventory: `ASSET_MANIFEST.md`. No Tech Mahindra marks are included.
