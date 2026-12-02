# Deployment (Vercel)

## Requirements

- HTTPS is mandatory: browsers only allow camera access on secure origins. Vercel provides TLS automatically.
- No backend or secrets are needed for this release.

## First deployment

1. Push this repo to GitHub (the `.gitignore` excludes `.env*`, `dist`, test output and `qr/`).
2. In Vercel: **Add New → Project → Import** the repo. The framework is detected as Vite; `vercel.json` sets:
   - Build: `npm run assets:validate && npm run build` (the build fails if any asset is missing or unlicensed)
   - Output: `dist`
   - Security headers and caching (see `SECURITY.md`)
3. Environment variables (Project → Settings → Environment Variables), all optional: `VITE_PRESENTER_TEXT`, `VITE_PRESENTER_LOGO`, `VITE_PRIVACY_CONTACT`, `VITE_MAX_CHARACTERS`, `VITE_UPLOAD_MAX_MB`, `VITE_PUBLIC_APP_URL`. Redeploy after changing them, because they are baked in at build time.
4. Node version: 20 or 22 (Project → Settings → General).
5. Optional custom domain: Project → Settings → Domains. Decide this **before** making the QR, since the QR encodes the final URL.

CLI alternative: `npx vercel` (preview) then `npx vercel --prod`.

## Verify production (before any QR is printed)

1. Open the production URL on an Android phone (Chrome) and an iPhone (Safari) on office Wi-Fi **and** mobile data.
2. Complete a full session: consent, camera photo, scene, cast, edit, generate, download. Repeat with upload.
3. Check the headers: `curl -sI https://<domain> | grep -i -E 'content-security|permissions-policy'`.
4. Fill in the device matrix in `TEST_PLAN.md`.

## Permanent application QR

```bash
npm run qr -- https://<final-production-domain>
# writes qr/filmyverse-app-qr.png (1600px) and .svg for print
```

The script refuses `http://`, `localhost`, and placeholder hosts. Print at least 3 × 3 cm with a quiet zone, test the printed copy on several phones, and record the URL and release version below.

| Release | Date | URL | Tested by |
|---|---|---|---|
| 0.1.0 | | | |

## Rollback

Vercel keeps every deployment. Project → Deployments → pick the last good one → **Promote to Production**. The QR keeps working because it points at the domain, not a deployment.

## Backend (Phase 4, not active)

When added: create the Supabase project, apply migrations with RLS, keep `SUPABASE_SERVICE_ROLE_KEY` in server-only (non-`VITE_`) variables used by Vercel Functions, add the Supabase origin to the CSP `connect-src` and `img-src`.
