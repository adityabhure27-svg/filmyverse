# Implementation plan and missing inputs

Status as of 2 Dec 2026. Spec: `docs/FILMYVERSE_SPEC.md`.

## Phase 0: findings

- No existing repository was supplied, so this is a fresh build (approved by the project owner). Nothing was overwritten.
- Hosting target: **Vercel** (static). No backend is needed for Phase 1.
- Stack chosen: React 19 + TypeScript (strict) + Vite 8; plain CSS design tokens (no Tailwind: one stylesheet was enough, and dropping it removes a dependency); HTML Canvas for compositing; `getUserMedia` for camera. No AR/3D libraries are installed because no current requirement needs them.

## Phase status

| Phase | Gate | Status |
|---|---|---|
| 1. Working booth without AI | Visitor completes and downloads a composed photo | **Done.** Passes in automated Chrome tests. Real-device gate still open. |
| 2. Person segmentation | Varied hair/clothing/lighting test set | Not started |
| 3. Live camera AR | Real Android + iOS | Not started |
| 4. Backend, admin, storage, photo QR | Security review | Not started |
| 5. Hardening, deployment, printed QR | All acceptance criteria | Partly done (headers, tests, docs); deployment pending |

## Recommended next steps

1. **Deploy a preview to Vercel** and run the Phase 1 real-device checklist in `TEST_PLAN.md` (Android Chrome, iPhone Safari, low-end phone, office Wi-Fi and mobile data).
2. **Phase 2 (segmentation):** evaluate MediaPipe Tasks Vision image segmenter (`@mediapipe/tasks-vision`, Apache-2.0 code). Before installing, verify the model card's terms separately from the code license. Self-host the `.wasm` and `.tflite` files under `public/models/` (keeps the CSP at `'self'`, though `'wasm-unsafe-eval'` will need adding to `script-src`). Run segmentation on the cropped portrait in a Web Worker, produce an alpha mask, and fall back to the framed insert on failure. The renderer already draws the portrait as one layer, so a cut-out bitmap drops in without changing the editor.
3. **Phase 3 (live AR):** only after Phase 2 passes on real devices. Use the same segmenter in video mode at reduced resolution and keep photo mode as the default.
4. **Phase 4:** only if share links or central admin are actually wanted. Supabase with RLS, private bucket, signed short-lived URLs, server-side admin auth, retention job.

## Missing inputs (setup requirements, not invented)

| # | Needed from | Item | Blocks |
|---|---|---|---|
| 1 | Brand team | Approved Tech Mahindra logo files, placement rules, wording for the welcome screen | Brand placement (slot exists: `VITE_PRESENTER_LOGO`, `VITE_PRESENTER_TEXT`) |
| 2 | Event owner | Sign-off on the 30 demo assets, or replacement licensed assets with license records | Setting `approved: true` |
| 3 | Event owner / legal | Approval of the privacy notice, a contact line (`VITE_PRIVACY_CONTACT`) and the retention position | Public launch |
| 4 | IT / owner | Vercel project + production domain (custom domain if wanted) | Deployment and the permanent QR |
| 5 | QA | Real devices: an Android phone, an iPhone, a low-end phone, a tablet | Phase 1 real-device gate |
| 6 | Owner | Decision on whether Phases 2–4 are wanted for this event | Planning |
