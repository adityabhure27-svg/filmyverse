// Generates the permanent application QR from the REAL deployed URL.
// Usage: npm run qr -- https://your-deployment.example   (or set VITE_PUBLIC_APP_URL)
// Refuses placeholders and non-HTTPS URLs so a wrong QR is never printed.
import { mkdir } from 'node:fs/promises';
import QRCode from 'qrcode';

const raw = process.argv[2] || process.env.VITE_PUBLIC_APP_URL || '';
let url;
try {
  url = new URL(raw);
} catch {
  console.error('Give the deployed URL: npm run qr -- https://<your-domain>');
  process.exit(1);
}
const bad = /example|localhost|127\.0\.0\.1|placeholder|your-/i;
if (url.protocol !== 'https:' || bad.test(url.hostname)) {
  console.error(`Refusing to make a production QR for ${url.href}: it must be the real, tested HTTPS deployment.`);
  process.exit(1);
}
await mkdir('qr', { recursive: true });
const opts = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#111014', light: '#FFFFFF' } };
await QRCode.toFile('qr/filmyverse-app-qr.png', url.href, { ...opts, width: 1600 });
await QRCode.toFile('qr/filmyverse-app-qr.svg', url.href, { ...opts, type: 'svg' });
console.log(`QR written to qr/ for ${url.href}\nScan the printed QR on several phones before putting it up.`);
