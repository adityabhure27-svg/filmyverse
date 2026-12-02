// Regenerates docs/ASSET_MANIFEST.md from public/assets/manifest.json.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
const m = JSON.parse(await readFile('public/assets/manifest.json', 'utf8'));
let md = `# Asset manifest\n\nGenerated from \`public/assets/manifest.json\` by \`node scripts/asset-doc.mjs\` on ${new Date().toISOString().slice(0, 10)}.\n\nAll current assets are **original demo artwork** generated procedurally by this project's scripts (no photographs, film stills, actor likenesses, fan art or third-party images). Creator: FILMYVERSE project build scripts. They are labelled \`approved: false\` until the event owner signs them off.\n\n`;
for (const kind of ['backgrounds', 'characters']) {
  md += `## ${kind[0].toUpperCase() + kind.slice(1)}\n\n| ID | Name | Category | File | Dimensions | Format | Source | License | Approved |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const a of m[kind]) {
    const meta = await sharp('public' + a.image).metadata();
    md += `| ${a.id} | ${a.name} | ${a.category} | \`${a.image}\` | ${meta.width}×${meta.height} | ${meta.format}${meta.hasAlpha ? ' (alpha)' : ''} | ${kind === 'characters' ? 'scripts/lib/characters.mjs' : 'scripts/lib/backgrounds.mjs'} | ${a.licenseStatus} (project-owned) | ${a.approved ? 'Yes' : 'Pending'} |\n`;
  }
  md += '\n';
}
md += `## Other bundled assets\n\n| Asset | Source | License |\n|---|---|---|\n| Rozha One font | @fontsource/rozha-one 5.3.0 (Indian Type Foundry) | SIL OFL 1.1, notice in \`public/licenses/\` |\n| Poppins font | @fontsource/poppins 5.3.0 (Indian Type Foundry / Poppins Project) | SIL OFL 1.1, notice in \`public/licenses/\` |\n| favicon.svg, frames, effects | Drawn in code by this project | Project-owned |\n| Tech Mahindra logo | **Not included**: awaiting approved files | n/a |\n`;
await writeFile('docs/ASSET_MANIFEST.md', md);
console.log('docs/ASSET_MANIFEST.md written');
