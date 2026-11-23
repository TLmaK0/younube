// Renders the Android TV app's launcher icons and its 320x180 leanback banner from OUR mark, the svg
// inside web/src/components/Logo.tsx (issue #26), so the app never drifts from the web logo.
// Usage: node scripts/tv-icons.mjs   (writes into android/app/src/main/res)
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

const res = 'android/app/src/main/res';
const red = readFileSync('web/src/styles/tokens.css', 'utf8').match(/--red:\s*([^;]+);/)[1];
const mark = readFileSync('web/src/components/Logo.tsx', 'utf8')
  .match(/<svg[\s\S]*?<\/svg>/)[0]
  .replace(/ (width|height|aria-hidden)="[^"]*"/g, '')
  .replace('var(--red)', red);
const icons = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

function iconHtml(size) {
  return `<body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px">${mark.replace('<svg', '<svg width="100%" height="100%"')}</div>`;
}

function bannerHtml() {
  return `<body style="margin:0;background:#0f0f0f">
    <div style="width:320px;height:180px;display:flex;align-items:center;justify-content:center;gap:10px">
      ${mark.replace('<svg', '<svg width="52" height="52"')}
      <span style="color:#fff;font:700 30px Roboto,Arial,sans-serif;letter-spacing:-1px">YouTube NoAds</span>
    </div>`;
}

async function shoot(page, html, size, file) {
  mkdirSync(dirname(file), { recursive: true });
  await page.setViewportSize(size);
  await page.setContent(html);
  await page.screenshot({ path: file, omitBackground: true });
  console.log(file);
}

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [density, px] of Object.entries(icons)) {
  await shoot(page, iconHtml(px), { width: px, height: px }, `${res}/mipmap-${density}/ic_launcher.png`);
}
await shoot(page, bannerHtml(), { width: 320, height: 180 }, `${res}/drawable-xhdpi/banner.png`);
await browser.close();
