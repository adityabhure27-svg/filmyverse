# Test plan and report

## Automated results (2 Dec 2026)

Environment: Linux, Node 22.23.5, Google Chrome for Testing 158.0.8127.88 (headless), Playwright 1.65.2. Production build served with production security headers. Camera = Chrome fake device.

| Suite | Result |
|---|---|
| `npm run typecheck` (strict) | Pass |
| `npm run lint` | Pass, 0 warnings |
| `npm test`: 23 unit tests (upload signatures, header dimensions, bomb/tiny/oversize rejection, cover-fit, crop mapping, reducer order/bounds/undo/reset, rotated hit-testing, filenames, manifest sanitising) | 23/23 pass |
| `npm run test:e2e`: 5 scenarios × 2 projects (Pixel 7 emulation, Desktop Chrome) | 10/10 pass |
| `npm run assets:validate` | 30 assets, 0 errors (30 "pending approval" warnings, expected) |
| `npm audit --omit=dev` | 0 vulnerabilities |

### E2E scenarios

| # | Scenario | Checks |
|---|---|---|
| 1 | Upload flow end to end | Consent; EXIF-rotated upload shown upright (aspect 0.75); crop; scene filter and select; cast multi-select, search, limit of 4 enforced, remove; editor drag moves the layer; bigger/rotate/flip/send back/undo; delete character; title, tagline, effect; preview; generate; 4:5 result; download is a real JPEG named `filmyverse-photo-<hex>.jpg` (>50 kB); Create Another resets; history cannot reach stale steps; **no console errors or CSP violations** |
| 2 | Camera flow | Explanation shown before permission; capture; **camera tracks stopped after capture**; retake; use; crop; own background upload; continue without characters; 16:9 |
| 3 | Camera permission denied | Readable message plus upload fallback |
| 4 | Invalid uploads | SVG disguised as `.jpg` rejected; 30000×30000 PNG header rejected before decoding |
| 5 | Headers and network | CSP, Permissions-Policy, X-Frame-Options present; no requests to any other host |

## Manual acceptance checklist (real devices still required)

Legend: ✅ verified automatically in Chrome · ⬜ needs real-device or deployment check · n/a not in this phase

| Area | Item | Status |
|---|---|---|
| QR/entry | Deployed URL opens from printed QR; HTTPS | ⬜ (not deployed yet) |
| | No login/installation; first screen loads on mobile | ✅ |
| Portrait | Permission explanation; capture; upload; retake/replace; orientation/crop; denial fallback | ✅ (fake camera) / ⬜ real camera |
| Background | Library; upload; camera capture; zoom/reposition/replace; invalid files rejected | ✅ |
| Characters | Multi-select; limit; search; categories; drag/resize/rotate/delete; layer order; reset | ✅ (mouse/buttons) / ⬜ real touch pinch |
| AR/segmentation | All items | n/a (Phase 2–3) |
| Export | All layers; no editor controls in export; download; native share only when supported | ✅ / ⬜ iOS download and share sheet |
| | Cloud link / photo QR | n/a (Phase 4) |
| | Create Another clears state | ✅ |
| Security/privacy | No secrets in bundle; upload validation; no public photo directory; consent visible | ✅ |
| | Admin route protected; storage policy; retention | n/a (no admin or storage exists) |

## Device/browser matrix: to be completed

| Device | OS / browser + version | Date | Tester | Result | Notes |
|---|---|---|---|---|---|
| Android phone (real) | Chrome | | | ⬜ | |
| iPhone (real) | Safari | | | ⬜ | Check download via Files, press-and-hold save, share sheet |
| Desktop | Chrome 158 (headless) | 2 Dec 2026 | automated | Pass | |
| Tablet viewport | | | | ⬜ | |
| Low-end Android (≤2 GB RAM) | Chrome | | | ⬜ | Standard size is pre-selected when `deviceMemory ≤ 2` |

## Bugs found during testing (fixed)

1. Generate Photo stayed on the preview screen: navigation used a stale guard. Fixed by guarding at render time.
2. Accepting a camera photo released the image it had just handed over, which blanked the crop view. Fixed by clearing ownership before unmount.
3. Welcome title clipped on 412 px-wide phones. Fixed with smaller responsive type.
4. Scene thumbnails stretched tall. Fixed with `height: auto`.

## Known limitations

- Pinch gestures were exercised only via code paths and unit math, not with real multi-touch hardware.
- iOS Safari is entirely untested.
