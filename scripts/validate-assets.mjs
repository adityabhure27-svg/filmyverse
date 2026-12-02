// Validates public/assets/manifest.json: every referenced file must exist,
// match its declared format/dimensions, and carry an allowed license status.
// Exits non-zero on any problem so it can gate CI and releases.
import { readFile, stat } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const ALLOWED_LICENSE = new Set(['original', 'verified', 'licensed']);
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

const manifest = JSON.parse(await readFile(join(pub, 'assets', 'manifest.json'), 'utf8'));
const errors = [];
const warnings = [];
const categoryIds = new Set(manifest.categories.map((c) => c.id));
const seen = new Set();

function safePath(p) {
  if (typeof p !== 'string' || !p.startsWith('/assets/') || p.includes('..')) return null;
  const full = normalize(join(pub, p));
  return full.startsWith(join(pub, 'assets')) ? full : null;
}

async function checkFile(label, p, expect) {
  const full = safePath(p);
  if (!full) return errors.push(`${label}: illegal path ${p}`);
  try {
    await stat(full);
  } catch {
    return errors.push(`${label}: missing file ${p}`);
  }
  const meta = await sharp(full).metadata();
  if (!['webp', 'png', 'jpeg'].includes(meta.format)) errors.push(`${label}: unsupported format ${meta.format}`);
  if (expect?.alpha && !meta.hasAlpha) errors.push(`${label}: character image must have transparency`);
  if (expect?.width && (meta.width !== expect.width || meta.height !== expect.height)) {
    errors.push(`${label}: declared ${expect.width}x${expect.height} but file is ${meta.width}x${meta.height}`);
  }
  return meta;
}

for (const kind of ['backgrounds', 'characters']) {
  for (const a of manifest[kind]) {
    const label = `${kind}/${a.id}`;
    if (!ID.test(a.id ?? '')) errors.push(`${label}: invalid id`);
    if (seen.has(a.id)) errors.push(`${label}: duplicate id`);
    seen.add(a.id);
    if (!categoryIds.has(a.category)) errors.push(`${label}: unknown category ${a.category}`);
    if (!ALLOWED_LICENSE.has(a.licenseStatus)) {
      (a.enabled ? errors : warnings).push(`${label}: licenseStatus "${a.licenseStatus}" is not publishable`);
    }
    if (!a.source) errors.push(`${label}: source is required`);
    if (!a.approved) warnings.push(`${label}: not yet approved by the event owner`);
    const meta = await checkFile(label, a.image, { alpha: kind === 'characters', width: a.width, height: a.height });
    await checkFile(`${label} (thumbnail)`, a.thumbnail);
    if (meta && kind === 'backgrounds' && Math.max(meta.width, meta.height) < 1920) warnings.push(`${label}: long edge below 1920px`);
    if (meta && kind === 'characters' && meta.height < 1500) warnings.push(`${label}: height below 1500px`);
  }
}

const approvedWarn = warnings.filter((w) => w.includes('not yet approved')).length;
for (const w of warnings.filter((w) => !w.includes('not yet approved'))) console.warn('WARN ', w);
if (approvedWarn) console.warn(`WARN  ${approvedWarn} assets are not yet approved by the event owner (expected for demo assets).`);
for (const e of errors) console.error('ERROR', e);
console.log(`${manifest.backgrounds.length} backgrounds, ${manifest.characters.length} characters checked; ${errors.length} errors.`);
process.exit(errors.length ? 1 : 0);
