import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const fixture = (name: string) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url));
const shots = process.env.SHOTS_DIR;

async function snap(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: false });
}

async function start(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'FILMYVERSE' })).toBeVisible();
  await snap(page, '01-welcome');
  await page.getByRole('button', { name: 'Start Creating' }).click();
  await expect(page.getByRole('heading', { name: 'Before your close-up' })).toBeVisible();
  await snap(page, '02-consent');
  await page.getByRole('button', { name: /I understand/ }).click();
  await expect(page.getByRole('heading', { name: 'Your star portrait' })).toBeVisible();
}

test('upload flow: compose, export and download a poster, then reset', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await start(page);
  await snap(page, '03-portrait-choose');

  // Upload a photo whose pixels are stored sideways with EXIF orientation 6.
  await page.getByTestId('file-input').setInputFiles(fixture('portrait-exif6.jpg'));
  await expect(page.getByRole('heading', { name: 'Frame your close-up' })).toBeVisible();
  await page.getByRole('button', { name: 'Original' }).click();
  const box = await page.locator('.crop').boundingBox();
  // Upright = 900x1200 = 0.75. Ignoring EXIF would give 1.33.
  expect(box!.width / box!.height).toBeCloseTo(0.75, 1);
  await page.getByRole('button', { name: '3:4' }).click();
  await snap(page, '04-crop');
  await page.getByRole('button', { name: 'Use this crop' }).click();

  // Background
  await expect(page.getByRole('heading', { name: 'Pick your scene' })).toBeVisible();
  await expect(page.getByTestId('next')).toBeDisabled();
  await page.getByRole('button', { name: 'Royal', exact: true }).click();
  await page.getByRole('button', { name: 'Palace at Dusk' }).click();
  await snap(page, '05-background');
  await page.getByTestId('next').click();

  // Characters: multi-select, limit, search
  await expect(page.getByRole('heading', { name: 'Cast your co-stars' })).toBeVisible();
  await page.getByRole('button', { name: 'The Maharaja' }).click();
  await page.getByRole('button', { name: 'The Rani' }).click();
  await page.getByPlaceholder('Search characters').fill('disco');
  await expect(page.locator('.thumb.is-character')).toHaveCount(1);
  await page.getByRole('button', { name: 'Disco Star' }).click();
  await page.getByPlaceholder('Search characters').fill('');
  await page.getByRole('button', { name: 'Robo Dost' }).click();
  await expect(page.getByText('4 / 4 selected')).toBeVisible();
  // Limit enforced: a fifth cannot be picked
  await expect(page.getByRole('button', { name: 'Cyber Hero' })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove Robo Dost' }).click();
  await expect(page.getByText('3 / 4 selected')).toBeVisible();
  await snap(page, '06-cast');
  await page.getByTestId('next').click();

  // Editor
  await expect(page.getByRole('heading', { name: 'Direct your poster' })).toBeVisible();
  const stage = page.getByTestId('stage');
  await expect(stage.locator('canvas')).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'The Maharaja' }).click(); // layer chip
  await expect(page.locator('.sel-box')).toBeVisible();
  const before = await page.locator('.sel-box').boundingBox();
  // Drag the selected character on the canvas
  const sb = await stage.boundingBox();
  await page.mouse.move(before!.x + before!.width / 2, before!.y + before!.height / 2);
  await page.mouse.down();
  await page.mouse.move(before!.x + before!.width / 2 + 30, before!.y + before!.height / 2 - 20, { steps: 5 });
  await page.mouse.up();
  const after = await page.locator('.sel-box').boundingBox();
  expect(after!.x - before!.x).toBeGreaterThan(20);
  // Resize, rotate, flip, reorder via buttons
  await page.getByRole('button', { name: 'Bigger' }).click();
  await page.getByRole('button', { name: 'Rotate right' }).click();
  await page.getByRole('button', { name: 'Flip' }).click();
  await page.getByRole('button', { name: 'Send back' }).click();
  // Undo restores the previous step
  await page.getByRole('button', { name: 'Undo' }).click();
  // Delete a character
  await page.getByRole('button', { name: 'Disco Star' }).click();
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.locator('.tool-panel .chip')).toHaveCount(3);
  // Title
  await page.getByRole('tab', { name: 'Title' }).click();
  await page.getByLabel('Movie title').fill('Office Ka Hero');
  await page.getByLabel('Tagline').fill('Coming soon to a meeting room near you');
  await page.getByRole('tab', { name: 'Look' }).click();
  await page.getByRole('button', { name: 'Sparkle' }).click();
  await page.getByRole('tab', { name: 'Arrange' }).click();
  await page.getByRole('button', { name: 'You', exact: true }).click();
  expect(sb).not.toBeNull();
  await snap(page, '07-editor');

  // Preview and export
  await page.getByTestId('next').click();
  await expect(page.getByRole('heading', { name: 'Final cut' })).toBeVisible();
  await page.waitForTimeout(600);
  await snap(page, '08-preview');
  await page.getByTestId('generate').click();
  await expect(page.getByRole('heading', { name: /That’s a wrap/ })).toBeVisible({ timeout: 20_000 });
  const img = page.getByTestId('result');
  await expect(img).toBeVisible();
  const natural = await img.evaluate((el: HTMLImageElement) => ({ w: el.naturalWidth, h: el.naturalHeight }));
  expect(natural.w / natural.h).toBeCloseTo(0.8, 2);
  await snap(page, '09-done');

  const downloadPromise = page.waitForEvent('download');
  await page.getByTestId('download').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^filmyverse-photo-[a-f0-9]+\.jpg$/);
  const path = await download.path();
  const bytes = readFileSync(path);
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1]).toBe(0xd8);
  expect(bytes.length).toBeGreaterThan(50_000);
  if (shots) {
    const { copyFileSync } = await import('node:fs');
    copyFileSync(path, `${shots}/${test.info().project.name}-export.jpg`);
  }

  // Create Another clears the session (no confirmation needed after download)
  await page.getByRole('button', { name: 'Create Another' }).click();
  await expect(page.getByRole('button', { name: 'Start Creating' })).toBeVisible();
  await page.getByRole('button', { name: 'Start Creating' }).click();
  await page.getByRole('button', { name: /I understand/ }).click();
  await expect(page.getByRole('heading', { name: 'Your star portrait' })).toBeVisible();
  // No portrait carried over: the editor is unreachable via history
  await page.goBack();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Your star portrait' })).toBeVisible();

  expect(errors).toEqual([]);
});

test('camera flow captures a portrait and stops the camera afterwards', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: /Take a Photo/ }).click();
  // Explanation is shown before any permission request
  await expect(page.getByText(/Your browser will ask for permission/)).toBeVisible();
  await page.getByRole('button', { name: 'Turn on camera' }).click();
  await expect(page.getByRole('button', { name: 'Take photo' })).toBeVisible();
  await page.waitForTimeout(500);
  await snap(page, '10-camera');
  await page.getByRole('button', { name: 'Take photo' }).click();
  await expect(page.getByRole('img', { name: 'The photo you just took' })).toBeVisible();
  const live = await page.evaluate(() => {
    const v = document.querySelector('video');
    const s = v?.srcObject as MediaStream | null;
    return s ? s.getTracks().filter((t) => t.readyState === 'live').length : 0;
  });
  expect(live).toBe(0);
  await page.getByRole('button', { name: 'Retake' }).click();
  await expect(page.getByRole('button', { name: 'Take photo' })).toBeVisible();
  await page.getByRole('button', { name: 'Take photo' }).click();
  await page.getByRole('button', { name: 'Use this photo' }).click();
  await expect(page.getByRole('heading', { name: 'Frame your close-up' })).toBeVisible();
  await page.getByRole('button', { name: 'Use this crop' }).click();
  await expect(page.getByRole('heading', { name: 'Pick your scene' })).toBeVisible();

  // Background via own upload
  await page.getByTestId('file-input').setInputFiles(fixture('background.png'));
  await expect(page.getByRole('button', { name: /Your background/ })).toBeVisible();
  await page.getByTestId('next').click();
  await page.getByTestId('next').click(); // continue without characters
  await expect(page.getByRole('heading', { name: 'Direct your poster' })).toBeVisible();
  await page.getByRole('tab', { name: 'Scene' }).click();
  await page.getByRole('button', { name: '16:9' }).click();
  await page.waitForTimeout(400);
  await snap(page, '11-landscape');
});

test('camera permission denied falls back to upload', async ({ browser }) => {
  const context = await browser.newContext({ permissions: [] });
  const page = await context.newPage();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
  });
  await start(page);
  await page.getByRole('button', { name: /Take a Photo/ }).click();
  await page.getByRole('button', { name: 'Turn on camera' }).click();
  await expect(page.getByRole('alert')).toContainText('Camera access was blocked');
  await expect(page.getByRole('button', { name: /Upload a photo instead/ })).toBeVisible();
  await context.close();
});

test('unsafe or invalid uploads are rejected with a readable message', async ({ page }) => {
  await start(page);
  await page.getByTestId('file-input').setInputFiles(fixture('fake-image.jpg'));
  await expect(page.getByRole('alert')).toContainText('JPEG, PNG or WebP');
  await page.getByTestId('file-input').setInputFiles(fixture('huge-dimensions.png'));
  await expect(page.getByRole('alert')).toContainText('too many pixels');
  await expect(page.getByRole('heading', { name: 'Your star portrait' })).toBeVisible();
});

test('production security headers are served and no external requests are made', async ({ page }) => {
  const external: string[] = [];
  const csp: string[] = [];
  page.on('console', (m) => /Content Security Policy/i.test(m.text()) && csp.push(m.text()));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.hostname !== 'localhost') external.push(r.url());
  });
  const res = await page.goto('./');
  const h = res!.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['permissions-policy']).toContain('camera=(self)');
  expect(h['x-frame-options']).toBe('DENY');
  await page.getByRole('button', { name: 'Start Creating' }).click();
  await page.getByRole('button', { name: /I understand/ }).click();
  expect(external).toEqual([]);
  expect(csp).toEqual([]);
});
