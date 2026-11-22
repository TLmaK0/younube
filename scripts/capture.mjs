// Captures Clearplay at the routes and viewports of the youtube.com reference captures, for the
// owner to compare side by side (issue #11). Usage: node scripts/capture.mjs <base-url> <out-dir>
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [base = 'http://localhost:8091', out = 'captures'] = process.argv.slice(2);
const routes = [
  ['home', '/', 6000],
  ['search', '/results?search_query=lofi+music', 5000],
  ['watch', '/watch?v=dQw4w9WgXcQ', 9000],
  ['channel', '/c/@NASA', 6000],
  ['shorts', '/shorts', 8000],
];
const looks = [
  ['dark', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }],
  ['light', { viewport: { width: 1440, height: 900 }, colorScheme: 'light' }],
  ['narrow', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true }],
];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [look, options] of looks) {
  const page = await (await browser.newContext({ ...options, locale: 'es-ES' })).newPage();
  for (const [name, path, wait] of routes) {
    await page.goto(base + path);
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${out}/${name}-${look}.png` });
    console.log(`${out}/${name}-${look}.png`);
  }
}
await browser.close();
