# Privacy

> **Requires approval:** the operating organisation must approve this notice, the retention position and any applicable legal requirements (e.g. India's DPDP Act 2023) before public launch. Owner/contact: **[to be supplied: `VITE_PRIVACY_CONTACT`]**.

## Camera

- Camera access is requested only after the visitor taps **Take a Photo**, and an explanation is shown first. Upload works without camera permission.
- The video is used only for a live preview and to capture one still. Tracks are stopped as soon as a photo is taken, the view is closed, or the visitor navigates away.
- No audio is requested.

## Local vs cloud processing

**All processing is local in this release.** Photos are decoded, cropped, composed and exported inside the visitor's browser tab. There is no server upload, no storage bucket, no gallery and no share link.

## Data collected

| Collected | Not collected |
|---|---|
| Nothing is sent to any server. Static files (app, artwork) are requested from the host, which keeps standard web-server logs (IP, user agent) per its own policy. | Names, emails, phone numbers, accounts, analytics, tracking cookies, advertising IDs, face recognition, biometric templates, sensitive-trait inference, location (EXIF GPS is stripped on import) |

## Consent

A consent dialog (summary of the points above) must be accepted before capture or upload. It asks visitors to use their own photo or photos of people who agreed to be included. A full privacy notice is available from the welcome screen.

## Retention and deletion

- Visitor images exist only in browser memory. They are released on **Create Another**, when replaced, and on page close (`pagehide`).
- Downloaded posters are saved on the visitor's own device under their control.
- When cloud storage is added (Phase 4), a configurable retention period (`PHOTO_RETENTION_HOURS`) with automatic deletion and no public listing is required.

## Reuse

Visitor photos are never used for model training, marketing or any other purpose.
