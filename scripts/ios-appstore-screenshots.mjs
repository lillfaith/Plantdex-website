#!/usr/bin/env node
/**
 * App Store screenshots from the BUILT EXPORT with seeded DEMO data only (TEST-safe).
 * No account, no email, no network backend: the export is built without Supabase env, so the app runs
 * signed out against localStorage, and this script writes a fixed demo collection into it.
 *
 * Usage (playwright-core is deliberately NOT a repo dependency; install it outside the repo):
 *   NODE_PATH=/path/to/node_modules node scripts/ios-appstore-screenshots.mjs [outDir=out] [dest=docs/release/app-store/screenshots]
 * Needs Chrome/Chromium: set CHROME_PATH (default /usr/bin/google-chrome).
 * Sizes: 6.9in = 1320x2868 (440x956 @3x), 6.5in = 1284x2778 (428x926 @3x).
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const root = resolve(process.argv[2] ?? 'out');
const dest = resolve(process.argv[3] ?? 'docs/release/app-store/screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let f = join(root, p);
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

/** A fixed demo collection: public plant ids only, fixed dates, nothing personal. */
const at = (d) => `2026-06-${String(d).padStart(2, '0')}T12:00:00.000Z`;
const found = ['taraxacum-officinale', 'rumex-obtusifolius', 'solidago-canadensis', 'chenopodium-album', 'urtica-dioica', 'oxalis-stricta', 'trifolium-pratense', 'lamium-purpureum', 'viola-sororia'];
const state = { version: 3, discoveries: {}, learned: {}, mastered: {}, research: {}, achievements: {} };
found.forEach((id, i) => { state.discoveries[id] = at(1 + i); });
found.slice(0, 4).forEach((id, i) => { state.learned[id] = at(10 + i); });
found.slice(0, 2).forEach((id, i) => { state.mastered[id] = at(14 + i); });
const seed = {
  'plantdex.herbdex.v1': JSON.stringify(state),
  'plantdex.welcome.v1:device': 'seen',
  'plantdex.walkthrough.v1:device': 'done',
};

const SHOTS = [
  ['01-herbdex', '/herbdex/'],
  ['02-card', '/herbdex/taraxacum-officinale/'],
  ['03-scan', '/scan/'],
  ['04-garden', '/garden/'],
  ['05-research', '/herbdex/research/'],
  ['06-profile', '/profile/'],
];
const SIZES = [['6.9in', 440, 956], ['6.5in', 428, 926]];

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [label, w, h] of SIZES) {
  mkdirSync(join(dest, label), { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) try { localStorage.setItem(k, v); } catch {} }, seed);
  for (const [name, path] of SHOTS) {
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    // A seeded collection triggers the one-time EARNED recap; dismiss it as a player would.
    for (let i = 0; i < 4; i++) {
      const done = page.getByRole('status').getByRole('button', { name: /^(done|skip)/i });
      if (!(await done.count())) break;
      await done.first().click();
      await page.waitForTimeout(500);
    }
    await page.screenshot({ path: join(dest, label, `${name}.png`), fullPage: false });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
server.close();
console.log('done');
