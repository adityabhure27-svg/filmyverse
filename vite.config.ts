/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `vite preview` serves the same security headers as production (vercel.json),
// so the e2e suite runs under the real Content Security Policy.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const prodHeaders = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [])
    .filter((h) => h.key !== 'Strict-Transport-Security')
    .map((h) => [h.key, h.value.replace(/; upgrade-insecure-requests/, '')]),
);

export default defineConfig({
  // Relative base: the same build works at a domain root or under /<repo>/ on GitHub Pages.
  base: './',
  plugins: [react()],
  build: { sourcemap: false, target: 'es2020' },
  preview: { headers: prodHeaders },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
  },
});
