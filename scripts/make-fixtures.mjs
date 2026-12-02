// Generates synthetic test images (no real people) for the e2e suite.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const dir = new URL('../tests/fixtures/', import.meta.url);
await mkdir(dir, { recursive: true });

// A cartoon "visitor" 900x1200 (portrait), stored rotated with EXIF orientation 6
// so the app must honour EXIF to show it upright.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200">
<rect width="900" height="1200" fill="#7fa7c9"/><rect y="900" width="900" height="300" fill="#4d6b52"/>
<ellipse cx="450" cy="1150" rx="330" ry="330" fill="#2f5d8a"/>
<circle cx="450" cy="520" r="210" fill="#d9a77f"/><path d="M240 470 Q450 220 660 470 Q560 360 450 380 Q340 360 240 470Z" fill="#2a1a14"/>
<circle cx="380" cy="520" r="18" fill="#222"/><circle cx="520" cy="520" r="18" fill="#222"/>
<path d="M380 620 Q450 670 520 620" stroke="#7a2a30" stroke-width="12" fill="none"/>
<text x="450" y="120" font-size="80" text-anchor="middle" fill="#fff" font-family="sans-serif">TOP</text></svg>`;
const upright = await sharp(Buffer.from(svg)).png().toBuffer();
await writeFile(new URL('portrait-exif6.jpg', dir), await sharp(upright).rotate(-90).withMetadata({ orientation: 6 }).jpeg({ quality: 88 }).toBuffer());

const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#f6a"/><stop offset="1" stop-color="#36c"/></linearGradient></defs><rect width="1600" height="1000" fill="url(#g)"/></svg>`;
await writeFile(new URL('background.png', dir), await sharp(Buffer.from(bg)).png().toBuffer());

await writeFile(new URL('fake-image.jpg', dir), '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>');
const bomb = Buffer.alloc(64);
Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]).copy(bomb);
bomb.writeUInt32BE(30000, 16);
bomb.writeUInt32BE(30000, 20);
await writeFile(new URL('huge-dimensions.png', dir), bomb);
console.log('fixtures written');
